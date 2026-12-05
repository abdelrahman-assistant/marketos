import { prisma } from '@/lib/prisma'
import type { Handler } from '../rpc'

export const cronHandlers: Record<string, Handler> = {
  checkExpired: (async (_ctx: unknown, req: { headers?: Record<string, string> }) => {
  try {
    const authHeader = req.headers?.authorization || ''
    const apiKey = process.env.CRON_API_KEY
    if (apiKey && authHeader !== `Bearer ${apiKey}`) {
      return { status: 401, json: { error: 'Unauthorized' } }
    }

    const now = new Date()
    const results: { id: string; action: string }[] = []

    const expiredGraceSubs = await prisma.subscription.findMany({
      where: {
        status: { in: ['canceled', 'expired'] },
        gracePeriodEndsAt: { not: null, lt: now },
      },
      select: { id: true, userId: true, planId: true },
    })

    if (expiredGraceSubs.length > 0) {
      const freePlan = await prisma.plan.findFirst({
        where: { name: 'free', isActive: true },
        select: { id: true },
      })

      if (freePlan) {
        for (const sub of expiredGraceSubs) {
          await prisma.subscription.update({
            where: { id: sub.id },
            data: { status: 'expired', planId: freePlan.id },
          })

          await prisma.subscriptionEvent.create({
            data: {
              subscriptionId: sub.id,
              eventType: 'downgraded',
              fromStatus: 'canceled',
              toStatus: 'expired',
              fromPlanId: sub.planId,
              toPlanId: freePlan.id,
              createdBy: sub.userId,
              metadata: { reason: 'grace_period_ended', auto_downgrade: true },
            },
          })

          results.push({ id: sub.id, action: 'downgraded_to_free' })
        }
      }
    }

    const TRIAL_DAY_MS = 24 * 60 * 60 * 1000
    const trialDeleteEnabled = process.env.TRIAL_DELETE_ENABLED === 'true'

    // ---- Paid renewal ladder -------------------------------------------------
    // A paid month that ends without a successful renewal: past_due plus a 7-day
    // grace with reminders, then every workspace of that owner is frozen read-only
    // and the social accounts are disconnected. The workspace and its content stay,
    // and paying at any point unfreezes everything on the next run.
    // Off unless RENEWAL_LADDER_ENABLED=true, so it can be tested before it bites.
    const renewalLadderEnabled = process.env.RENEWAL_LADDER_ENABLED === 'true'
    if (renewalLadderEnabled) {
      const RENEWAL_GRACE_MS = 7 * 24 * 60 * 60 * 1000
      const unpaid = await prisma.subscription.findMany({
        where: {
          status: { in: ['active', 'past_due'] },
          expiresAt: { not: null, lt: now },
          deletedAt: null,
        },
        select: {
          id: true,
          userId: true,
          workspaceId: true,
          status: true,
          expiresAt: true,
          gracePeriodEndsAt: true,
          plan: { select: { name: true } },
          user: { select: { email: true, displayName: true } },
          events: { select: { eventType: true } },
        },
      })

      for (const sub of unpaid) {
        const periodEnd = sub.expiresAt as Date
        const events = new Set(sub.events.map((e) => e.eventType))
        const graceEnds = sub.gracePeriodEndsAt ?? new Date(periodEnd.getTime() + RENEWAL_GRACE_MS)
        const daysSinceEnd = Math.floor((now.getTime() - periodEnd.getTime()) / TRIAL_DAY_MS)

        // Day 0 - the paid month ended unpaid: past_due + first reminder.
        if (sub.status === 'active') {
          await prisma.subscription.update({
            where: { id: sub.id },
            data: { status: 'past_due', gracePeriodEndsAt: graceEnds },
          })
          await prisma.subscriptionEvent.create({
            data: {
              subscriptionId: sub.id,
              eventType: 'renewal_past_due',
              fromStatus: 'active',
              toStatus: 'past_due',
              createdBy: sub.userId,
              metadata: { reason: 'renewal_unpaid', periodEnd: periodEnd.toISOString(), graceEndsAt: graceEnds.toISOString() },
            },
          })
          if (sub.user?.email) {
            try {
              const { sendSubscriptionExpiring } = await import('@/lib/resend/send')
              const name = sub.user.displayName || sub.user.email.split('@')[0]
              await sendSubscriptionExpiring(sub.user.email, name, graceEnds.toISOString().slice(0, 10), `${process.env.NEXT_PUBLIC_APP_URL || ''}/plans`)
            } catch (err) {
              console.error('[email] renewal reminder failed:', err)
            }
          }
          try {
            const { sendFcmToUser } = await import('@/lib/fcm/send')
            await sendFcmToUser(
              sub.userId,
              {
                title: '\u23f3 \u0627\u0634\u062a\u0631\u0627\u0643\u0643 \u0627\u0646\u062a\u0647\u0649',
                body: '\u062f\u0641\u0639\u0629 \u0627\u0644\u062a\u062c\u062f\u064a\u062f \u0645\u0627\u0648\u0635\u0644\u062a\u0634. \u0639\u0646\u062f\u0643 7 \u0623\u064a\u0627\u0645 \u0642\u0628\u0644 \u0645\u0627 \u0645\u0633\u0627\u062d\u0627\u062a \u0627\u0644\u0639\u0645\u0644 \u062a\u062a\u062c\u0645\u062f.',
              },
              undefined,
              'RENEWAL_PAST_DUE',
              '/plans'
            )
          } catch (err) {
            console.error('[FCM] renewal reminder failed:', err)
          }
          results.push({ id: sub.id, action: 'renewal_past_due' })
        }

        // Day 3 and day 6 reminders while still inside the grace window.
        for (const day of [3, 6]) {
          const evt = `renewal_reminder_${day}`
          if (events.has(evt) || daysSinceEnd < day || now >= graceEnds) continue
          try {
            const { sendFcmToUser } = await import('@/lib/fcm/send')
            await sendFcmToUser(
              sub.userId,
              { title: '\u062f\u0641\u0639\u0629 \u0627\u0644\u062a\u062c\u062f\u064a\u062f \u0644\u0633\u0647 \u0645\u062a\u0628\u0642\u064a\u0629', body: '\u0644\u0633\u0647 \u0641\u0627\u0636\u0644 \u0642\u0644\u064a\u0644 \u0648\u0645\u0633\u0627\u062d\u0627\u062a \u0627\u0644\u0639\u0645\u0644 \u0647\u062a\u062a\u062c\u0645\u062f. \u0627\u062f\u0641\u0639 \u0645\u0646 \u0635\u0641\u062d\u0629 \u0627\u0644\u062e\u0637\u0637.' },
              undefined,
              'RENEWAL_REMINDER',
              '/plans'
            )
          } catch (err) {
            console.error('[FCM] renewal reminder failed:', err)
          }
          await prisma.subscriptionEvent.create({
            data: {
              subscriptionId: sub.id,
              eventType: evt,
              fromStatus: 'past_due',
              toStatus: 'past_due',
              createdBy: sub.userId,
              metadata: { reason: `renewal_reminder_day_${day}` },
            },
          })
          results.push({ id: sub.id, action: evt })
        }

        // Day 7 - grace over: freeze every workspace and disconnect the accounts.
        if (!events.has('renewal_frozen') && now >= graceEnds) {
          const summary: Record<string, unknown> = {}
          const workspaces = await prisma.workspace.findMany({
            where: { ownerId: sub.userId, deletedAt: null },
            select: { id: true },
          })
          const frozen = await prisma.workspace.updateMany({
            where: { ownerId: sub.userId, deletedAt: null, paymentFrozenAt: null },
            data: { paymentFrozenAt: now },
          })
          summary.frozenWorkspaces = frozen.count
          summary.workspaceCount = workspaces.length

          if (!trialDeleteEnabled) {
            summary.skipped = 'dry_run'
          } else {
            const disconnected: Record<string, number> = {}
            for (const ws of workspaces) {
              try {
                const { uploadPostCreds, deleteProfile } = await import('@/lib/publishing/uploadpost')
                const { profileNameForWorkspace } = await import('@/lib/publishing/uploadpost-connect')
                const creds = await uploadPostCreds()
                if (creds) {
                  await deleteProfile({ apiKey: creds.apiKey, user: profileNameForWorkspace(ws.id) })
                }
                const removed = await prisma.publishingConnection.deleteMany({ where: { workspaceId: ws.id } })
                disconnected[ws.id] = removed.count
              } catch (err) {
                console.error('[renewal] disconnect step failed:', err)
              }
            }
            summary.disconnected = disconnected
          }

          await prisma.subscriptionEvent.create({
            data: {
              subscriptionId: sub.id,
              eventType: 'renewal_frozen',
              fromStatus: 'past_due',
              toStatus: 'past_due',
              createdBy: sub.userId,
              metadata: summary as never,
            },
          })
          results.push({ id: sub.id, action: 'renewal_frozen' })
        }
      }

      // Unfreeze as soon as the owner has a live subscription again: the freeze
      // clears itself on the next run, so a payment never leaves a workspace stuck.
      const frozenNow = await prisma.workspace.findMany({
        where: { paymentFrozenAt: { not: null } },
        select: { id: true, ownerId: true },
      })
      if (frozenNow.length) {
        const owners = Array.from(new Set(frozenNow.map((w) => w.ownerId)))
        const live = await prisma.subscription.findMany({
          where: {
            userId: { in: owners },
            status: { in: ['active', 'trial'] },
            deletedAt: null,
            // A free-plan row must never unfreeze a workspace: only a paid plan
            // that is still running counts as "the renewal came through".
            plan: { priceEgp: { gt: 0 } },
            OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
          },
          select: { userId: true },
        })
        const ok = new Set(live.map((s) => s.userId))
        const clear = frozenNow.filter((w) => ok.has(w.ownerId)).map((w) => w.id)
        if (clear.length) {
          await prisma.workspace.updateMany({ where: { id: { in: clear } }, data: { paymentFrozenAt: null } })
          results.push({ id: 'unfreeze', action: `renewal_unfrozen:${clear.length}` })
        }
      }
    }

    const expiredActiveSubs = await prisma.subscription.findMany({
      where: { status: 'active', expiresAt: { lt: now } },
      select: { id: true, userId: true, planId: true },
    })

    // Manual Pro subscriptions expiring in 3 days AND 5 days — warning emails.
    // Adapted to the real schema (expiresAt / eventType). One event per window
    // prevents duplicate sends. TODO: FCM notification will be added here in next sprint.
    const expiryWindows = [
      { days: 3, eventType: 'expiry_warning_3d_sent' },
      { days: 5, eventType: 'expiry_warning_5d_sent' },
    ] as const

    for (const { days, eventType } of expiryWindows) {
      const windowEnd = new Date(now.getTime() + days * 24 * 60 * 60 * 1000)
      const expiringSoon = await prisma.subscription.findMany({
        where: {
          status: 'active',
          expiresAt: { gte: now, lte: windowEnd },
          NOT: { events: { some: { eventType } } },
        },
        select: {
          id: true,
          userId: true,
          expiresAt: true,
          user: { select: { email: true, displayName: true } },
        },
      })

      for (const sub of expiringSoon) {
        if (!sub.user?.email || !sub.expiresAt) continue
        try {
          const { sendSubscriptionExpiring } = await import('@/lib/resend/send')
          const email = sub.user.email
          const name = sub.user.displayName || email.split('@')[0]
          const endsAt = sub.expiresAt.toISOString().slice(0, 10)
          const upgradeUrl = `${process.env.NEXT_PUBLIC_APP_URL || ''}/plans`
          await sendSubscriptionExpiring(email, name, endsAt, upgradeUrl)
          await prisma.subscriptionEvent.create({
            data: {
              subscriptionId: sub.id,
              eventType,
              fromStatus: 'active',
              toStatus: 'active',
              createdBy: sub.userId,
              metadata: { reason: `expiring_in_${days}_days` },
            },
          })
          results.push({ id: sub.id, action: eventType })
        } catch (err) {
          console.error('[email] expiry-warning email failed:', err)
        }
      }
    }

    if (expiredActiveSubs.length > 0) {
      for (const sub of expiredActiveSubs) {
        await prisma.subscription.update({
          where: { id: sub.id },
          data: { status: 'expired' },
        })

        await prisma.subscriptionEvent.create({
          data: {
            subscriptionId: sub.id,
            eventType: 'expired',
            fromStatus: 'active',
            toStatus: 'expired',
            fromPlanId: sub.planId,
            toPlanId: null,
            createdBy: sub.userId,
            metadata: { reason: 'subscription_expired' },
          },
        })

        // Trigger 5 — subscription expired: FCM (awaited; timing doesn't matter in cron)
        try {
          const { sendFcmToUser } = await import('@/lib/fcm/send')
          const { FCM_MESSAGES } = await import('@/lib/fcm/messages')
          await sendFcmToUser(
            sub.userId,
            FCM_MESSAGES.SUBSCRIPTION_EXPIRED(),
            undefined,
            'SUBSCRIPTION_EXPIRED',
            '/settings'
          )
        } catch (err) {
          console.error('[FCM] expired notification failed:', err)
        }

        results.push({ id: sub.id, action: 'expired' })
      }
    }

    // Triggers 3 & 4 — subscription expiring in 5 / 3 days: FCM bands.
    // Adapted to the real schema (expiresAt / eventType / createdBy).
    // Separate fcm_expiry_*_sent events dedupe FCM independently from email
    // warnings. Awaiting is fine in cron.
    const { sendFcmToUser: sendExpiryFcm } = await import('@/lib/fcm/send').catch(() => ({
      sendFcmToUser: null as null | ((userId: string, n: { title: string; body: string }, data?: Record<string, string>, type?: string, link?: string) => Promise<void>),
    }))
    const { FCM_MESSAGES: EXPIRY_MESSAGES } = await import('@/lib/fcm/messages').catch(() => ({
      FCM_MESSAGES: null as null | typeof import('@/lib/fcm/messages')['FCM_MESSAGES'],
    }))
    const { formatDateArUTC } = await import('@/lib/format-date')
    const DAY_MS = 24 * 60 * 60 * 1000
    const fcmBands = [
      { days: 5, eventType: 'fcm_expiry_5_sent', type: 'SUBSCRIPTION_EXPIRING_5', message: EXPIRY_MESSAGES?.SUBSCRIPTION_EXPIRING_5 },
      { days: 3, eventType: 'fcm_expiry_3_sent', type: 'SUBSCRIPTION_EXPIRING_3', message: EXPIRY_MESSAGES?.SUBSCRIPTION_EXPIRING_3 },
    ] as const

    if (sendExpiryFcm && EXPIRY_MESSAGES) {
      for (const { days, eventType, type, message } of fcmBands) {
        if (!message) continue
        const bandStart = new Date(now.getTime() + (days - 1) * DAY_MS)
        const bandEnd = new Date(now.getTime() + days * DAY_MS)
        const expiring = await prisma.subscription.findMany({
          where: {
            status: 'active',
            expiresAt: { gte: bandStart, lte: bandEnd },
            NOT: { events: { some: { eventType } } },
          },
          select: { id: true, userId: true, expiresAt: true },
        })

        for (const sub of expiring) {
          if (!sub.expiresAt) continue
          try {
            await sendExpiryFcm(
              sub.userId,
              message(formatDateArUTC(sub.expiresAt)),
              undefined,
              type,
              '/settings'
            )
            await prisma.subscriptionEvent.create({
              data: {
                subscriptionId: sub.id,
                eventType,
                fromStatus: 'active',
                toStatus: 'active',
                createdBy: sub.userId,
                metadata: { reason: `fcm_expiring_in_${days}_days` },
              },
            })
            results.push({ id: sub.id, action: eventType })
          } catch (err) {
            console.error('[FCM] expiry-band notification failed:', err)
          }
        }
      }
    }

    // ---- Free trial lifecycle -------------------------------------------------
    // Day 6: warning. Day 7: the workspace goes read-only. Day 8: connected
    // social accounts are disconnected and the Upload-Post profile is deleted,
    // while the workspace itself stays in MarketOS so a late payment only means
    // reconnecting. Nothing here ever touches a paid workspace: the query only
    // picks subscriptions still in `trial`, and a payment flips that status.
    const trialSubs = await prisma.subscription.findMany({
      where: { status: 'trial', trialEndsAt: { not: null }, deletedAt: null },
      select: {
        id: true,
        userId: true,
        workspaceId: true,
        planId: true,
        trialEndsAt: true,
        gracePeriodEndsAt: true,
        plan: { select: { name: true, priceEgp: true } },
        user: { select: { email: true, displayName: true } },
        events: { select: { eventType: true } },
      },
    })

    for (const sub of trialSubs) {
      const trialEnds = sub.trialEndsAt as Date
      const events = new Set(sub.events.map((e) => e.eventType))
      const graceEnds = sub.gracePeriodEndsAt ?? new Date(trialEnds.getTime() + TRIAL_DAY_MS)

      // Day 6 - one day before the trial ends.
      const warnAt = new Date(trialEnds.getTime() - TRIAL_DAY_MS)
      if (!events.has('trial_warning_sent') && now >= warnAt && now < trialEnds) {
        const endsAt = trialEnds.toISOString().slice(0, 10)
        if (sub.user?.email) {
          try {
            const { sendSubscriptionExpiring } = await import('@/lib/resend/send')
            const name = sub.user.displayName || sub.user.email.split('@')[0]
            await sendSubscriptionExpiring(sub.user.email, name, endsAt, `${process.env.NEXT_PUBLIC_APP_URL || ''}/plans`)
          } catch (err) {
            console.error('[email] trial warning failed:', err)
          }
        }
        try {
          const { sendFcmToUser } = await import('@/lib/fcm/send')
          await sendFcmToUser(
            sub.userId,
            {
              title: '⏳ تجربتك المجانية بتنتهي بكرة',
              body: `آخر يوم في التجربة ${endsAt}. اشترك تكمل شغلك من غير ما تتوقف.`,
            },
            undefined,
            'TRIAL_ENDING',
            '/plans'
          )
        } catch (err) {
          console.error('[FCM] trial warning failed:', err)
        }
        await prisma.subscriptionEvent.create({
          data: {
            subscriptionId: sub.id,
            eventType: 'trial_warning_sent',
            fromStatus: 'trial',
            toStatus: 'trial',
            createdBy: sub.userId,
            metadata: { reason: 'trial_ends_in_one_day' },
          },
        })
        results.push({ id: sub.id, action: 'trial_warning_sent' })
      }

      // Day 7 - trial over, workspace read-only.
      if (!events.has('trial_read_only_set') && now >= trialEnds && now < graceEnds) {
        if (sub.workspaceId) {
          await prisma.workspace.updateMany({
            where: { id: sub.workspaceId, trialReadOnlyAt: null },
            data: { trialReadOnlyAt: now },
          })
        }
        await prisma.subscriptionEvent.create({
          data: {
            subscriptionId: sub.id,
            eventType: 'trial_read_only_set',
            fromStatus: 'trial',
            toStatus: 'trial',
            createdBy: sub.userId,
            metadata: { reason: 'trial_ended_read_only', workspaceId: sub.workspaceId },
          },
        })
        results.push({ id: sub.id, action: 'trial_read_only_set' })
      }

      // Day 8 - grace over: disconnect the accounts, delete the Upload-Post profile.
      if (!events.has('trial_accounts_disconnected') && now >= graceEnds) {
        const summary: Record<string, unknown> = { workspaceId: sub.workspaceId }
        if (!sub.workspaceId) {
          summary.skipped = 'no_workspace'
        } else if (!trialDeleteEnabled) {
          summary.skipped = 'dry_run'
        } else {
          try {
            const { uploadPostCreds, deleteProfile } = await import('@/lib/publishing/uploadpost')
            const { profileNameForWorkspace } = await import('@/lib/publishing/uploadpost-connect')
            const creds = await uploadPostCreds()
            if (creds) {
              // Deleting the profile removes every social connection tied to it,
              // which is exactly the day-8 step.
              await deleteProfile({ apiKey: creds.apiKey, user: profileNameForWorkspace(sub.workspaceId) })
              summary.deletedProfile = true
            } else {
              summary.skipped = 'uploadpost_not_configured'
            }
            const removed = await prisma.publishingConnection.deleteMany({ where: { workspaceId: sub.workspaceId } })
            summary.disconnected = removed.count
          } catch (err) {
            console.error('[trial] disconnect step failed:', err)
            summary.error = (err as Error).message
          }
        }
        await prisma.subscriptionEvent.create({
          data: {
            subscriptionId: sub.id,
            eventType: 'trial_accounts_disconnected',
            fromStatus: 'trial',
            toStatus: 'trial',
            createdBy: sub.userId,
            metadata: summary as never,
          },
        })
        results.push({ id: sub.id, action: 'trial_accounts_disconnected' })
      }
    }

    return { status: 200, json: { processed: results.length, results } }
  } catch (err) {
    console.error('Check-expired error:', err)
    return { status: 500, json: { error: 'Cron processing failed' } }
  }
  }) as unknown as Handler,
}
