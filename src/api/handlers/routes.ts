import { prisma } from '@/lib/prisma'
import { validateEmailVerificationToken, verifyUserEmail } from '../auth-core'
import { createPaymentIntent } from '@/lib/payments/paymob'
import { resolvePaymentProvider } from '@/lib/payments/config'
import type { ApiCtx } from '../context'
import type { Handler } from '../rpc'

interface RouteReq {
  method: string
  query: Record<string, string>
  body: Record<string, unknown> | null
}
interface RouteRes {
  status: number
  json?: unknown
  redirect?: string
}

const SITE_URL = () => (process.env.NEXT_PUBLIC_APP_URL || 'https://marktos.online').replace(/\/$/, '')

const route = (fn: (ctx: ApiCtx | null, req: RouteReq) => Promise<RouteRes>) => fn as unknown as Handler

function chatStart(n: 'discord' | 'slack') {
  return route(async (ctx, req) => {
    const { requireUserCtx, requireWorkspaceAccessCtx } = await import('../guards')
    const workspaceId = String(req.query.workspaceId || '')
    try {
      const { role } = await requireWorkspaceAccessCtx(ctx, workspaceId, 'any')
      if (role !== 'admin' && role !== 'manager') throw new Error('Forbidden')
      const userId = requireUserCtx(ctx).user.id
      const { loadPlatformCfg } = await import('./social')
      if (!(await loadPlatformCfg())[n].enabled) throw new Error('disabled by the platform owner')
      const { chatAuthorizeUrl } = await import('@/lib/publishing/chatwebhooks')
      return { status: 307, redirect: await chatAuthorizeUrl(n, userId, workspaceId) }
    } catch (e) {
      console.error(`[${n}] start failed`, e instanceof Error ? e.message : e)
      return { status: 307, redirect: `${SITE_URL()}/workspace/${encodeURIComponent(workspaceId)}/connect?error=1` }
    }
  })
}

function chatCallback(n: 'discord' | 'slack') {
  return route(async (ctx, req) => {
    const { requireUserCtx, requireWorkspaceAccessCtx } = await import('../guards')
    let workspaceId = ''
    try {
      const code = String(req.query.code || '')
      const state = String(req.query.state || '')
      if (!code || !state) throw new Error('Missing code')
      const { chatExchange } = await import('@/lib/publishing/chatwebhooks')
      const r = await chatExchange(n, state, code)
      workspaceId = r.w
      const { role } = await requireWorkspaceAccessCtx(ctx, workspaceId, 'any')
      if (role !== 'admin' && role !== 'manager') throw new Error('Forbidden')
      const userId = requireUserCtx(ctx).user.id
      if (r.u !== userId) throw new Error('State does not match the signed-in user')
      const { encryptToken } = await import('@/lib/crypto')
      const secretEnc = encryptToken(JSON.stringify({ chatWebhook: n, url: r.url }))
      await prisma.socialAccount.upsert({
        where: { workspaceId_network_handle: { workspaceId, network: n, handle: r.handle } },
        create: { userId, workspaceId, network: n, handle: r.handle, externalId: r.externalId, secretEnc },
        update: { externalId: r.externalId, secretEnc, status: 'active' },
      })
      return { status: 307, redirect: `${SITE_URL()}/workspace/${encodeURIComponent(workspaceId)}/connect?connected=${n}` }
    } catch (e) {
      console.error(`[${n}] callback failed`, e instanceof Error ? e.message : e)
      return { status: 307, redirect: workspaceId ? `${SITE_URL()}/workspace/${encodeURIComponent(workspaceId)}/connect?error=1` : `${SITE_URL()}/workspace` }
    }
  })
}

export const routesHandlers: Record<string, Handler> = {
  blueskyStart: route(async (ctx, req) => {
    const { requireUserCtx, requireWorkspaceAccessCtx } = await import('../guards')
    const workspaceId = String(req.query.workspaceId || '')
    try {
      await requireWorkspaceAccessCtx(ctx, workspaceId, 'any')
      const userId = requireUserCtx(ctx).user.id
      const { loadPlatformCfg } = await import('./social')
      if (!(await loadPlatformCfg()).bluesky.enabled) throw new Error('Bluesky is disabled by the platform owner')
      const { blueskyOAuth } = await import('@/lib/atproto-oauth')
      const url = await (await blueskyOAuth()).authorize('https://bsky.social', {
        scope: 'atproto transition:generic',
        state: JSON.stringify({ u: userId, w: workspaceId }),
      })
      return { status: 307, redirect: url.toString() }
    } catch (e) {
      console.error('[bluesky] start failed', e)
      return { status: 307, redirect: `${SITE_URL()}/workspace/${encodeURIComponent(workspaceId)}/connect?error=1` }
    }
  }),
  blueskyCallback: route(async (ctx, req) => {
    const { requireUserCtx, requireWorkspaceAccessCtx } = await import('../guards')
    let workspaceId = ''
    try {
      const { blueskyOAuth } = await import('@/lib/atproto-oauth')
      const { session, state } = await (await blueskyOAuth()).callback(new URLSearchParams(req.query as Record<string, string>))
      const st = JSON.parse(state || '{}') as { u?: string; w?: string }
      workspaceId = String(st.w || '')
      await requireWorkspaceAccessCtx(ctx, workspaceId, 'any')
      const userId = requireUserCtx(ctx).user.id
      if (st.u !== userId) throw new Error('State does not match the signed-in user')
      const did = session.did
      let handle: string = did
      try {
        const r = await fetch(`https://public.api.bsky.app/xrpc/app.bsky.actor.getProfile?actor=${encodeURIComponent(did)}`)
        if (r.ok) handle = String(((await r.json()) as { handle?: string }).handle || did)
      } catch { /* keep did as the label */ }
      const { encryptToken } = await import('@/lib/crypto')
      const secretEnc = encryptToken(JSON.stringify({ oauth: true, did }))
      await prisma.socialAccount.upsert({
        where: { workspaceId_network_handle: { workspaceId, network: 'bluesky', handle: handle.toLowerCase() } },
        create: { userId, workspaceId, network: 'bluesky', handle: handle.toLowerCase(), externalId: did, secretEnc },
        update: { externalId: did, secretEnc, status: 'active' },
      })
      return { status: 307, redirect: `${SITE_URL()}/workspace/${encodeURIComponent(workspaceId)}/connect?connected=bluesky` }
    } catch (e) {
      console.error('[bluesky] callback failed', e)
      return { status: 307, redirect: workspaceId ? `${SITE_URL()}/workspace/${encodeURIComponent(workspaceId)}/connect?error=1` : `${SITE_URL()}/workspace` }
    }
  }),
  discordStart: chatStart('discord'),
  discordCallback: chatCallback('discord'),
  slackStart: chatStart('slack'),
  slackCallback: chatCallback('slack'),
  mastodonStart: route(async (ctx, req) => {
    const { requireUserCtx, requireWorkspaceAccessCtx } = await import('../guards')
    const workspaceId = String(req.query.workspaceId || '')
    const back = (q: string) => ({ status: 307, redirect: `${SITE_URL()}/workspace/${encodeURIComponent(workspaceId)}/connect?${q}` })
    try {
      const { role } = await requireWorkspaceAccessCtx(ctx, workspaceId, 'any')
      if (role !== 'admin' && role !== 'manager') throw new Error('Forbidden')
      const userId = requireUserCtx(ctx).user.id
      const { loadPlatformCfg } = await import('./social')
      if (!(await loadPlatformCfg()).mastodon.enabled) throw new Error('Mastodon is disabled by the platform owner')
      const { cleanInstance, mastodonAuthorizeUrl } = await import('@/lib/publishing/mastodon')
      const instance = cleanInstance(String(req.query.instance || 'mastodon.social'))
      return { status: 307, redirect: await mastodonAuthorizeUrl(instance, userId, workspaceId) }
    } catch (e) {
      console.error('[mastodon] start failed', e instanceof Error ? e.message : e)
      return back('error=1')
    }
  }),
  mastodonCallback: route(async (ctx, req) => {
    const { requireUserCtx, requireWorkspaceAccessCtx } = await import('../guards')
    let workspaceId = ''
    try {
      const code = String(req.query.code || '')
      const state = String(req.query.state || '')
      if (!code || !state) throw new Error('Missing code')
      const { mastodonExchange } = await import('@/lib/publishing/mastodon')
      const r = await mastodonExchange(state, code)
      workspaceId = r.w
      const { role } = await requireWorkspaceAccessCtx(ctx, workspaceId, 'any')
      if (role !== 'admin' && role !== 'manager') throw new Error('Forbidden')
      const userId = requireUserCtx(ctx).user.id
      if (r.u !== userId) throw new Error('State does not match the signed-in user')
      const handle = `${r.username.split('@')[0]}@${r.i}`.toLowerCase()
      const { encryptToken } = await import('@/lib/crypto')
      const secretEnc = encryptToken(JSON.stringify({ mastodon: true, instance: r.i, token: r.token }))
      await prisma.socialAccount.upsert({
        where: { workspaceId_network_handle: { workspaceId, network: 'mastodon', handle } },
        create: { userId, workspaceId, network: 'mastodon', handle, externalId: r.accountId, secretEnc },
        update: { externalId: r.accountId, secretEnc, status: 'active' },
      })
      return { status: 307, redirect: `${SITE_URL()}/workspace/${encodeURIComponent(workspaceId)}/connect?connected=mastodon` }
    } catch (e) {
      console.error('[mastodon] callback failed', e instanceof Error ? e.message : e)
      return { status: 307, redirect: workspaceId ? `${SITE_URL()}/workspace/${encodeURIComponent(workspaceId)}/connect?error=1` : `${SITE_URL()}/workspace` }
    }
  }),
  paymentsWebhook: (async (ctx: unknown, req: unknown) => (await import('./webhook')).webhookHandlers.paymob(ctx as never, req as never)) as unknown as Handler,
  paymentsStripeWebhook: (async (ctx: unknown, req: unknown) => (await import('./webhook')).webhookHandlers.stripe(ctx as never, req as never)) as unknown as Handler,
  paymentsPolarWebhook: (async (ctx: unknown, req: unknown) => (await import('./webhook')).webhookHandlers.polar(ctx as never, req as never)) as unknown as Handler,
  cronCheckExpired: (async (ctx: unknown, req: unknown) => (await import('./cron')).cronHandlers.checkExpired(ctx as never, req as never)) as unknown as Handler,
  verifyEmail: route(async (_ctx, req) => {
    const siteUrl = SITE_URL()
    const token = req.query.token || ''
    if (!token) return { status: 307, redirect: `${siteUrl}/login` }
    const userId = await validateEmailVerificationToken(token)
    if (!userId) return { status: 307, redirect: `${siteUrl}/login` }
    await verifyUserEmail(userId)
    try {
      const user = await prisma.user.findUnique({ where: { id: userId }, select: { email: true, displayName: true } })
      if (user?.email) {
        const { sendWelcomeEmail } = await import('@/lib/resend/send')
        const name = user.displayName || user.email.split('@')[0]
        await sendWelcomeEmail(user.email, name, `${siteUrl}/workspace`)
      }
    } catch (err) {
      console.error('[email] welcome email failed:', err)
    }
    return { status: 307, redirect: `${siteUrl}/workspace?verified=true` }
  }),

  publicContent: route(async (_ctx, req) => {
    const { slug, start, end } = (req.body ?? {}) as { slug?: string; start?: string; end?: string }
    if (!slug || !start || !end) return { status: 400, json: { error: 'Missing parameters' } }
    const link = await prisma.sharedLink.findFirst({ where: { slug, isActive: true }, select: { workspaceId: true } })
    if (!link) return { status: 403, json: { error: 'Invalid or disabled share link' } }
    const rows = await prisma.content.findMany({
      where: { workspaceId: link.workspaceId, deletedAt: null, plannedAt: { gte: new Date(start), lt: new Date(end) } },
      orderBy: { plannedAt: 'asc' },
      select: { id: true, title: true, caption: true, platform: true, platforms: true, mediaUrls: true, plannedAt: true, scheduledAt: true, publishedAt: true, status: true, createdAt: true, updatedAt: true },
    })
    return {
      status: 200,
      json: rows.map((c) => ({
        id: c.id, title: c.title, caption: c.caption, platform: c.platform, platforms: c.platforms, media_urls: c.mediaUrls,
        planned_at: c.plannedAt ? c.plannedAt.toISOString() : null,
        scheduled_at: c.scheduledAt ? c.scheduledAt.toISOString() : null,
        published_at: c.publishedAt ? c.publishedAt.toISOString() : null,
        status: c.status, created_at: c.createdAt.toISOString(), updated_at: c.updatedAt.toISOString(),
      })),
    }
  }),

  fcmRegister: route(async (ctx, req) => {
    if (!ctx) return { status: 401, json: { error: 'Unauthorized' } }
    const token = typeof req.body?.token === 'string' ? req.body.token : ''
    if (!token) return { status: 400, json: { error: 'Missing token' } }
    await prisma.fcmToken.upsert({ where: { token }, update: { userId: ctx.user.id }, create: { token, userId: ctx.user.id } })
    return { status: 200, json: { ok: true } }
  }),

  paymentsCreate: route(async (ctx, req) => {
    try {
      if (!ctx) return { status: 401, json: { error: 'Unauthorized' } }
      const user = ctx.user
      const planName = (req.body?.planName as string) || ''
      const planRow = await prisma.plan.findFirst({ where: { name: planName, isActive: true, deletedAt: null } })
      if (!planRow) return { status: 400, json: { error: 'Invalid plan' } }

      const requestedProvider = ((req.body?.provider as string) || 'auto').toLowerCase()
      const provider = requestedProvider === 'auto' ? await resolvePaymentProvider() : requestedProvider

      if (provider === 'polar') {
        const { createPolarCheckout } = await import('@/lib/payments/polar')
        const billingCycle = (req.body?.billingCycle as string) === 'annual' ? 'annual' : 'monthly'
        const amountEgp = billingCycle === 'annual' ? (planRow.priceEgpAnnual ?? planRow.priceEgp) : planRow.priceEgp
        if (!amountEgp) return { status: 400, json: { error: 'This plan is free' } }
        const workspaceId = (req.body?.workspaceId as string) || ''
        const back = workspaceId
          ? `${SITE_URL()}/workspace/${workspaceId}/settings?tab=billing`
          : `${SITE_URL()}/workspace`
        const { checkoutUrl, sessionId } = await createPolarCheckout({
          planName,
          billingCycle,
          userId: user.id,
          userEmail: user.email ?? undefined,
          successUrl: `${back}&payment=success`,
        })
        const existingSub = await prisma.subscription.findFirst({
          where: { userId: user.id, status: { in: ['active', 'pending'] } },
        })
        const subData = {
          planId: planRow.id,
          status: 'pending',
          paymentProvider: 'polar',
          paymentId: sessionId,
          amountEgp,
        }
        if (existingSub) {
          await prisma.subscription.update({ where: { id: existingSub.id }, data: subData })
        } else {
          await prisma.subscription.create({ data: { userId: user.id, ...subData } })
        }
        return { status: 200, json: { checkoutUrl } }
      }

      if (provider === 'stripe') {
        const { createStripeCheckout } = await import('@/lib/payments/stripe')
        const billingCycle = (req.body?.billingCycle as string) === 'annual' ? 'annual' : 'monthly'
        const amountEgp = billingCycle === 'annual' ? (planRow.priceEgpAnnual ?? planRow.priceEgp) : planRow.priceEgp
        if (!amountEgp) return { status: 400, json: { error: 'This plan is free' } }
        const workspaceId = (req.body?.workspaceId as string) || ''
        const back = workspaceId
          ? `${SITE_URL()}/workspace/${workspaceId}/settings?tab=billing`
          : `${SITE_URL()}/workspace`
        const { checkoutUrl, sessionId } = await createStripeCheckout({
          planName,
          billingCycle,
          amountEgp,
          userEmail: user.email ?? undefined,
          userName: user.displayName ?? user.email?.split('@')[0] ?? 'User',
          successUrl: `${back}&payment=success`,
          cancelUrl: `${back}&payment=canceled`,
        })
        const existingSub = await prisma.subscription.findFirst({ where: { userId: user.id, status: { in: ['active', 'pending'] } } })
        const subData = {
          planId: planRow.id,
          status: 'pending',
          paymentProvider: 'stripe',
          paymentId: sessionId,
          amountEgp,
        }
        if (existingSub) {
          await prisma.subscription.update({ where: { id: existingSub.id }, data: subData })
        } else {
          await prisma.subscription.create({ data: { userId: user.id, ...subData } })
        }
        return { status: 200, json: { checkoutUrl } }
      }

      const { checkoutUrl, paymentId } = await createPaymentIntent(
        planName,
        user.email ?? undefined,
        user.displayName ?? user.email?.split('@')[0] ?? 'User',
      )
      const existing = await prisma.subscription.findFirst({ where: { userId: user.id, status: { in: ['active', 'pending'] } } })
      if (existing) {
        await prisma.subscription.update({
          where: { id: existing.id },
          data: { planId: planRow.id, status: 'pending', paymentProvider: 'paymob', paymentId },
        })
      } else {
        await prisma.subscription.create({
          data: { userId: user.id, planId: planRow.id, status: 'pending', paymentProvider: 'paymob', paymentId },
        })
      }
      return { status: 200, json: { checkoutUrl } }
    } catch (err) {
      console.error('Payment creation error:', err)
      return { status: 500, json: { error: err instanceof Error ? err.message : 'Payment failed' } }
    }
  }),
}
