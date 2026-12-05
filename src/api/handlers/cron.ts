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
    const TRIAL_DAY_MS = 24 * 60 * 60 * 1000
    const trialDeleteEnabled = process.env.TRIAL_DELETE_ENABLED === 'true'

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
