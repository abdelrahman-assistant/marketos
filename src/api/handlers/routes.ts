import { prisma } from '@/lib/prisma'
import { validateEmailVerificationToken, verifyUserEmail } from '../auth-core'
import { createPaymentIntent } from '@/lib/payments/paymob'
import { resolvePaymentProvider } from '@/lib/payments/config'
import { linkFlowBegin, release, doneUrl, markConnected, type LinkFlow } from '@/lib/connect-links'
import type { ApiCtx } from '../context'
import type { Handler } from '../rpc'

interface RouteReq {
  method: string
  query: Record<string, string>
  body: Record<string, unknown> | null
  cookies?: Record<string, string>
}
interface RouteRes {
  status: number
  json?: unknown
  redirect?: string
  cookies?: { name: string; value: string; maxAge: number; httpOnly?: boolean }[]
}

const SITE_URL = () => (process.env.NEXT_PUBLIC_APP_URL || 'https://marktos.online').replace(/\/$/, '')

const route = (fn: (ctx: ApiCtx | null, req: RouteReq) => Promise<RouteRes>) => fn as unknown as Handler

const GOOGLE_REDIRECT = () => `${SITE_URL()}/api/auth/google/callback`
async function googleCreds(): Promise<{ id: string; secret: string } | null> {
  const row = await prisma.systemSetting.findUnique({ where: { key: 'auth.google' } })
  const v = (row?.value ?? {}) as { clientId?: string; clientSecret?: string }
  const id = String(v.clientId || process.env.GOOGLE_CLIENT_ID || '')
  const secret = String(v.clientSecret || process.env.GOOGLE_CLIENT_SECRET || '')
  return id && secret ? { id, secret } : null
}
const SESSION_COOKIE_NAME = () => process.env.SESSION_COOKIE_NAME || 'session_token'

// Per-channel billing: connecting a network requires a paid channel pass.
// Returns the paywall redirect target when no unconsumed pass credit exists.
async function channelPaywallRedirect(workspaceId: string, network: string): Promise<string | null> {
  const { channelConnectPaidUntil } = await import('@/lib/billing/channels')
  const paidUntil = await channelConnectPaidUntil(workspaceId, network)
  if (paidUntil === null) return `${SITE_URL()}/workspace/${encodeURIComponent(workspaceId)}/connect?paywall=${encodeURIComponent(network)}`
  return null
}

async function stampPassCredit(workspaceId: string, network: string): Promise<{ paidUntil?: Date }> {
  const { consumeChannelPassCredit } = await import('@/lib/billing/channels')
  const paidUntil = await consumeChannelPassCredit(workspaceId, network)
  return paidUntil ? { paidUntil } : {}
}

function chatStart(n: 'discord' | 'slack') {
  return route(async (ctx, req) => {
    const { requireUserCtx, requireWorkspaceAccessCtx } = await import('../guards')
    const workspaceId = String(req.query.workspaceId || '')
    try {
      const { permissions } = await requireWorkspaceAccessCtx(ctx, workspaceId, 'any')
      if (!permissions.includes('channels')) throw new Error('Forbidden')
      const userId = requireUserCtx(ctx).user.id
      const { loadPlatformCfg } = await import('./social')
      if (!(await loadPlatformCfg())[n].enabled) throw new Error('disabled by the platform owner')
      const paywall = await channelPaywallRedirect(workspaceId, n)
      if (paywall) return { status: 307, redirect: paywall }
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
    let lf: LinkFlow | null = null
    let linkMode = false
    try {
      const code = String(req.query.code || '')
      const state = String(req.query.state || '')
      if (!code || !state) throw new Error('Missing code')
      const { chatExchange } = await import('@/lib/publishing/chatwebhooks')
      const r = await chatExchange(n, state, code)
      workspaceId = r.w
      linkMode = !!(r as { r?: string }).r
      lf = await linkFlowBegin(r as { r?: string; k?: string; w?: string }, req.cookies?.mos_cl, n)
      let userId: string
      if (lf) {
        userId = lf.userId
        workspaceId = lf.workspaceId
      } else {
        const { permissions } = await requireWorkspaceAccessCtx(ctx, workspaceId, 'any')
        if (!permissions.includes('channels')) throw new Error('Forbidden')
        userId = requireUserCtx(ctx).user.id
        if (r.u !== userId) throw new Error('State does not match the signed-in user')
      }
      const { encryptToken } = await import('@/lib/crypto')
      const secretEnc = encryptToken(JSON.stringify({ chatWebhook: n, url: r.url }))
      const pass = await stampPassCredit(workspaceId, n)
      await prisma.socialAccount.upsert({
        where: { workspaceId_network_handle: { workspaceId, network: n, handle: r.handle } },
        create: { userId, workspaceId, network: n, handle: r.handle, externalId: r.externalId, secretEnc, ...pass },
        update: { externalId: r.externalId, secretEnc, status: 'active', ...pass },
      })
      if (lf) await markConnected(lf.req, r.handle)
      return { status: 307, redirect: lf ? doneUrl(true, n) : `${SITE_URL()}/workspace/${encodeURIComponent(workspaceId)}/connect?connected=${n}` }
    } catch (e) {
      console.error(`[${n}] callback failed`, e instanceof Error ? e.message : e)
      if (lf) await release(lf.req.id)
      if (linkMode || !ctx) return { status: 307, redirect: doneUrl(false) }
      const why = e instanceof Error ? e.message.slice(0, 240) : ''
      return {
        status: 307,
        redirect: workspaceId
          ? `${SITE_URL()}/workspace/${encodeURIComponent(workspaceId)}/connect?error=1${why ? `&msg=${encodeURIComponent(why)}` : ''}`
          : `${SITE_URL()}/workspace`,
      }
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
      const paywall = await channelPaywallRedirect(workspaceId, 'bluesky')
      if (paywall) return { status: 307, redirect: paywall }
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
      const pass = await stampPassCredit(workspaceId, 'bluesky')
      await prisma.socialAccount.upsert({
        where: { workspaceId_network_handle: { workspaceId, network: 'bluesky', handle: handle.toLowerCase() } },
        create: { userId, workspaceId, network: 'bluesky', handle: handle.toLowerCase(), externalId: did, secretEnc, ...pass },
        update: { externalId: did, secretEnc, status: 'active', ...pass },
      })
      return { status: 307, redirect: `${SITE_URL()}/workspace/${encodeURIComponent(workspaceId)}/connect?connected=bluesky` }
    } catch (e) {
      console.error('[bluesky] callback failed', e)
      return { status: 307, redirect: workspaceId ? `${SITE_URL()}/workspace/${encodeURIComponent(workspaceId)}/connect?error=1` : `${SITE_URL()}/workspace` }
    }
  }),
  googleEnabled: route(async () => ({ status: 200, json: { enabled: !!(await googleCreds()) } })),
  googleStart: route(async () => {
    const c = await googleCreds()
    if (!c) return { status: 307, redirect: `${SITE_URL()}/login?google=unavailable` }
    const state = (await import('crypto')).randomBytes(24).toString('hex')
    const q = new URLSearchParams({ client_id: c.id, redirect_uri: GOOGLE_REDIRECT(), response_type: 'code', scope: 'openid email profile', state, prompt: 'select_account' })
    return { status: 307, redirect: `https://accounts.google.com/o/oauth2/v2/auth?${q}`, cookies: [{ name: 'g_state', value: state, maxAge: 600 }] }
  }),
  googleCallback: route(async (_ctx, req) => {
    const fail = { status: 307, redirect: `${SITE_URL()}/login?google=error`, cookies: [{ name: 'g_state', value: '', maxAge: 0 }] }
    try {
      const code = String(req.query.code || '')
      const state = String(req.query.state || '')
      const cookieState = String(req.cookies?.g_state || '')
      if (!code || !state || !cookieState || state !== cookieState) throw new Error('state mismatch')
      const c = await googleCreds()
      if (!c) throw new Error('not configured')
      const tok = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ code, client_id: c.id, client_secret: c.secret, redirect_uri: GOOGLE_REDIRECT(), grant_type: 'authorization_code' }), signal: AbortSignal.timeout(15000) })
      const tj = (await tok.json().catch(() => ({}))) as { access_token?: string }
      if (!tok.ok || !tj.access_token) throw new Error('token exchange failed')
      const ui = await fetch('https://openidconnect.googleapis.com/v1/userinfo', { headers: { authorization: `Bearer ${tj.access_token}` }, signal: AbortSignal.timeout(15000) })
      const info = (await ui.json().catch(() => ({}))) as { email?: string; email_verified?: boolean; name?: string; picture?: string }
      if (!ui.ok || !info.email || info.email_verified !== true) throw new Error('email not verified by Google')
      const email = info.email.trim().toLowerCase()
      const core = await import('../auth-core')
      let user = await core.getUserByEmail(email)
      let created = false
      if (!user) {
        // New Google accounts need the 13+ confirmation made on the register page.
        if (String(req.cookies?.mos_age13 || '') !== '1') {
          return { status: 307, redirect: `${SITE_URL()}/register?age=required`, cookies: [{ name: 'g_state', value: '', maxAge: 0 }] }
        }
        const rnd = (await import('crypto')).randomBytes(24).toString('hex')
        user = await core.createUser(email, rnd, { displayName: info.name || email.split('@')[0], avatarUrl: info.picture || '', emailVerified: true, signupMethod: 'google', ageConfirmedAt: new Date().toISOString() })
        created = true
      } else if (!user.emailVerified) {
        await prisma.user.update({ where: { id: user.id }, data: { emailVerified: true } })
      }
      const admin = !!user.isAdmin || (await core.isAdminUser(user.id))
      const token = await core.createSession(user.id)
      await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } }).catch(() => {})
      if (created) {
        try {
          const { sendOwnerNewUser } = await import('@/lib/resend/send')
          await sendOwnerNewUser({ userName: user.displayName || email, userEmail: email, registeredAt: new Date().toISOString() })
        } catch { /* never break sign-in */ }
      }
      const maxAge = core.SESSION_EXPIRES_IN / 1000
      return {
        status: 307,
        redirect: `${SITE_URL()}${admin ? '/admin' : '/workspace'}`,
        cookies: [
          { name: 'g_state', value: '', maxAge: 0 },
          { name: SESSION_COOKIE_NAME(), value: token, maxAge },
          { name: 'is_admin', value: admin ? '1' : '0', maxAge, httpOnly: false },
        ],
      }
    } catch (e) {
      console.error('[google] sign-in failed', e instanceof Error ? e.message : e)
      return fail
    }
  }),
  discordStart: chatStart('discord'),
  discordCallback: chatCallback('discord'),
  slackStart: chatStart('slack'),
  slackCallback: chatCallback('slack'),
  linkedinStart: route(async (ctx, req) => {
    const { requireUserCtx, requireWorkspaceAccessCtx } = await import('../guards')
    const workspaceId = String(req.query.workspaceId || '')
    try {
      const { permissions } = await requireWorkspaceAccessCtx(ctx, workspaceId, 'any')
      if (!permissions.includes('channels')) throw new Error('Forbidden')
      const userId = requireUserCtx(ctx).user.id
      const { loadPlatformCfg } = await import('./social')
      if (!(await loadPlatformCfg()).linkedin?.enabled) throw new Error('LinkedIn is disabled by the platform owner')
      const paywall = await channelPaywallRedirect(workspaceId, 'linkedin')
      if (paywall) return { status: 307, redirect: paywall }
      const { linkedinAuthorizeUrl } = await import('@/lib/publishing/linkedin')
      return { status: 307, redirect: await linkedinAuthorizeUrl(userId, workspaceId) }
    } catch (e) {
      console.error('[linkedin] start failed', e instanceof Error ? e.message : e)
      return { status: 307, redirect: `${SITE_URL()}/workspace/${encodeURIComponent(workspaceId)}/connect?error=1` }
    }
  }),
  linkedinCallback: route(async (ctx, req) => {
    const { requireUserCtx, requireWorkspaceAccessCtx } = await import('../guards')
    let workspaceId = ''
    let lf: LinkFlow | null = null
    let linkMode = false
    try {
      const code = String(req.query.code || '')
      const state = String(req.query.state || '')
      if (!code || !state) throw new Error('Missing code')
      const { linkedinExchange } = await import('@/lib/publishing/linkedin')
      const r = await linkedinExchange(state, code)
      workspaceId = r.w
      linkMode = !!(r as { r?: string }).r
      lf = await linkFlowBegin(r as { r?: string; k?: string; w?: string }, req.cookies?.mos_cl, 'linkedin')
      let userId: string
      if (lf) {
        userId = lf.userId
        workspaceId = lf.workspaceId
      } else {
        const { permissions } = await requireWorkspaceAccessCtx(ctx, workspaceId, 'any')
        if (!permissions.includes('channels')) throw new Error('Forbidden')
        userId = requireUserCtx(ctx).user.id
        if (r.u !== userId) throw new Error('State does not match the signed-in user')
      }
      const { encryptToken } = await import('@/lib/crypto')
      const secretEnc = encryptToken(JSON.stringify({ linkedin: true, token: r.token, sub: r.sub }))
      const handle = r.name.trim().toLowerCase().slice(0, 100) || 'linkedin user'
      const pass = await stampPassCredit(workspaceId, 'linkedin')
      await prisma.socialAccount.upsert({
        where: { workspaceId_network_handle: { workspaceId, network: 'linkedin', handle } },
        create: { userId, workspaceId, network: 'linkedin', handle, externalId: r.sub, secretEnc, ...pass },
        update: { externalId: r.sub, secretEnc, status: 'active', ...pass },
      })
      // Organization pages the member admins: each becomes its own channel so
      // the composer can post as the profile or as a page.
      for (const org of r.orgs || []) {
        const orgHandle = org.name.trim().toLowerCase().slice(0, 100) || `page ${org.id}`
        const orgSecret = encryptToken(JSON.stringify({ linkedin: true, token: r.token, sub: r.sub, orgId: org.id }))
        await prisma.socialAccount.upsert({
          where: { workspaceId_network_handle: { workspaceId, network: 'linkedin', handle: orgHandle } },
          create: { userId, workspaceId, network: 'linkedin', handle: orgHandle, externalId: `urn:li:organization:${org.id}`, secretEnc: orgSecret, ...pass },
          update: { externalId: `urn:li:organization:${org.id}`, secretEnc: orgSecret, status: 'active', ...pass },
        })
      }
      if (lf) await markConnected(lf.req, handle)
      return { status: 307, redirect: lf ? doneUrl(true, 'linkedin') : `${SITE_URL()}/workspace/${encodeURIComponent(workspaceId)}/connect?connected=linkedin` }
    } catch (e) {
      console.error('[linkedin] callback failed', e instanceof Error ? e.message : e)
      if (lf) await release(lf.req.id)
      if (linkMode || !ctx) return { status: 307, redirect: doneUrl(false) }
      return { status: 307, redirect: workspaceId ? `${SITE_URL()}/workspace/${encodeURIComponent(workspaceId)}/connect?error=1` : `${SITE_URL()}/workspace` }
    }
  }),
  // LinkedIn Page: connected through Postiz (the platform's approved LinkedIn app). The customer
  // signs in on the Postiz connect page, then lands on the callback, which finds the new channel.
  linkedinPageStart: route(async (ctx, req) => {
    const { requireUserCtx, requireWorkspaceAccessCtx } = await import('../guards')
    const workspaceId = String(req.query.workspaceId || '')
    try {
      const { permissions } = await requireWorkspaceAccessCtx(ctx, workspaceId, 'any')
      if (!permissions.includes('channels')) throw new Error('Forbidden')
      const userId = requireUserCtx(ctx).user.id
      const { loadPlatformCfg } = await import('./social')
      if (!(await loadPlatformCfg()).linkedin_page?.enabled) throw new Error('LinkedIn Page is disabled by the platform owner')
      const { postizCreds, postizConnectLink, listIntegrations } = await import('@/lib/publishing/postiz')
      const creds = await postizCreds()
      if (!creds) throw new Error('LinkedIn Page is not set up yet')
      // One page per pass. A lapsed page (slot released, pass still valid) reconnects without paying again.
      const existing = await prisma.socialAccount.findMany({ where: { workspaceId, network: 'linkedin_page' }, select: { status: true, paidUntil: true } })
      if (existing.some((a) => a.status === 'active')) throw new Error('A LinkedIn Page is already connected')
      const reconnect = existing.some((a) => a.status === 'reconnect' && a.paidUntil && a.paidUntil > new Date())
      if (!reconnect) {
        const paywall = await channelPaywallRedirect(workspaceId, 'linkedin_page')
        if (paywall) return { status: 307, redirect: paywall }
      }
      const known = (await listIntegrations(creds)).map((i) => String(i.id || '')).filter(Boolean)
      const state = (await import('crypto')).randomBytes(18).toString('hex')
      await prisma.oauthKv.create({ data: { kind: 'postiz-page-state', key: state, value: JSON.stringify({ u: userId, w: workspaceId, known }), expiresAt: new Date(Date.now() + 55 * 60_000) } })
      const back = `${SITE_URL()}/api/social/linkedin_page/callback?state=${state}`
      return { status: 307, redirect: await postizConnectLink(creds, 'linkedin-page', back) }
    } catch (e) {
      console.error('[linkedin_page] start failed', e instanceof Error ? e.message : e)
      return { status: 307, redirect: `${SITE_URL()}/workspace/${encodeURIComponent(workspaceId)}/connect?error=1` }
    }
  }),
  linkedinPageCallback: route(async (ctx, req) => {
    const { requireUserCtx, requireWorkspaceAccessCtx } = await import('../guards')
    let workspaceId = ''
    let lf: LinkFlow | null = null
    let linkMode = false
    try {
      const state = String(req.query.state || '')
      if (!/^[a-f0-9]{36}$/.test(state)) throw new Error('Missing state')
      const row = await prisma.oauthKv.findUnique({ where: { kind_key: { kind: 'postiz-page-state', key: state } } })
      await prisma.oauthKv.deleteMany({ where: { kind: 'postiz-page-state', key: state } })
      if (!row || (row.expiresAt && row.expiresAt < new Date())) throw new Error('State expired')
      const st = JSON.parse(row.value) as { u: string; w: string; known: string[]; r?: string; k?: string }
      workspaceId = st.w
      linkMode = !!st.r
      let userId: string
      if (st.r) {
        // Client link flow: identity is the request row, never a session. The link dies only after the channel is confirmed.
        const peek = await prisma.channelAccessRequest.findUnique({ where: { id: st.r } })
        if (!peek || peek.workspaceId !== st.w) throw new Error('This link is no longer valid')
        userId = peek.createdBy
      } else {
        const { permissions } = await requireWorkspaceAccessCtx(ctx, workspaceId, 'any')
        if (!permissions.includes('channels')) throw new Error('Forbidden')
        userId = requireUserCtx(ctx).user.id
        if (st.u !== userId) throw new Error('State does not match the signed-in user')
      }
      const { postizCreds, listIntegrations } = await import('@/lib/publishing/postiz')
      const creds = await postizCreds()
      if (!creds) throw new Error('LinkedIn Page is not set up yet')
      // The redirect query is forgeable: the connected channel is confirmed from Postiz itself.
      const fresh = (await listIntegrations(creds)).filter((i) => i.identifier === 'linkedin-page' && i.id && !i.disabled && !st.known.includes(String(i.id)))
      const claimed = fresh.length ? await prisma.socialAccount.findMany({ where: { network: 'linkedin_page', externalId: { in: fresh.map((i) => String(i.id)) } }, select: { externalId: true } }) : []
      const ch = fresh.find((i) => !claimed.some((c) => c.externalId === i.id))
      if (!ch || !ch.id) throw new Error('No new LinkedIn Page channel found in Postiz')
      if (st.r) lf = await linkFlowBegin(st, req.cookies?.mos_cl, 'linkedin_page')
      const { encryptToken } = await import('@/lib/crypto')
      const secretEnc = encryptToken(JSON.stringify({ postiz: true, integrationId: String(ch.id), channelType: 'linkedin-page' }))
      const handle = String(ch.profile || ch.name || '').trim().toLowerCase().slice(0, 100) || 'linkedin page'
      const pass = await stampPassCredit(workspaceId, 'linkedin_page')
      // Reconnecting a lapsed page: reuse the parked account (keeps its pass and history) even if the page was renamed.
      const parked = await prisma.socialAccount.findFirst({ where: { workspaceId, network: 'linkedin_page', status: 'reconnect' }, select: { id: true } })
      if (parked) {
        await prisma.socialAccount.update({ where: { id: parked.id }, data: { handle, externalId: String(ch.id), secretEnc, status: 'active', ...pass } })
      } else {
        await prisma.socialAccount.upsert({
          where: { workspaceId_network_handle: { workspaceId, network: 'linkedin_page', handle } },
          create: { userId, workspaceId, network: 'linkedin_page', handle, externalId: String(ch.id), secretEnc, ...pass },
          update: { externalId: String(ch.id), secretEnc, status: 'active', ...pass },
        })
      }
      if (lf) await markConnected(lf.req, handle)
      return { status: 307, redirect: lf ? doneUrl(true, 'linkedin_page') : `${SITE_URL()}/workspace/${encodeURIComponent(workspaceId)}/connect?connected=linkedin_page` }
    } catch (e) {
      console.error('[linkedin_page] callback failed', e instanceof Error ? e.message : e)
      if (lf) await release(lf.req.id)
      if (linkMode || !ctx) return { status: 307, redirect: doneUrl(false) }
      return { status: 307, redirect: workspaceId ? `${SITE_URL()}/workspace/${encodeURIComponent(workspaceId)}/connect?error=1` : `${SITE_URL()}/workspace` }
    }
  }),
  // Upload-Post: workspace Connect button. Creates the profile, mints the branded
  // single-use connect page for that one platform, and returns to the callback.
  uploadPostStart: route(async (ctx, req) => {
    const { requireUserCtx, requireWorkspaceAccessCtx } = await import('../guards')
    const workspaceId = String(req.query.workspaceId || '')
    const network = String(req.query.network || '')
    try {
      const { permissions } = await requireWorkspaceAccessCtx(ctx, workspaceId, 'any')
      if (!permissions.includes('channels')) throw new Error('Forbidden')
      requireUserCtx(ctx)
      const { uploadPostServes, beginUploadPostConnect } = await import('@/lib/publishing/uploadpost-connect')
      if (!(await uploadPostServes(network))) throw new Error('Upload-Post does not serve that network')
      const paywall = await channelPaywallRedirect(workspaceId, network)
      if (paywall) return { status: 307, redirect: paywall }
      const ws = await prisma.workspace.findUnique({ where: { id: workspaceId }, select: { name: true } })
      const url = await beginUploadPostConnect({
        workspaceId,
        network,
        workspaceName: ws?.name,
        redirectUrl: `${SITE_URL()}/api/social/uploadpost/callback`,
        logoUrl: `${SITE_URL()}/brand/png/marketos-mark-dark-512.png`,
      })
      return { status: 307, redirect: url }
    } catch (e) {
      const why = e instanceof Error ? e.message : ''
      console.error('[uploadpost] start failed', why)
      return {
        status: 307,
        redirect: `${SITE_URL()}/workspace/${encodeURIComponent(workspaceId)}/connect?error=1${why ? `&msg=${encodeURIComponent(why.slice(0, 240))}` : ''}`,
      }
    }
  }),
  uploadPostCallback: route(async (ctx, req) => {
    let workspaceId = ''
    let lf: LinkFlow | null = null
    let linkMode = false
    try {
      const { takeUploadPostState, confirmUploadPostPlatform } = await import('@/lib/publishing/uploadpost-connect')
      const st = await takeUploadPostState(String(req.query.state || ''))
      if (!st) throw new Error('State expired')
      workspaceId = st.w
      linkMode = !!st.r
      let userId: string
      if (st.r) {
        const peek = await prisma.channelAccessRequest.findUnique({ where: { id: String(st.r) } })
        if (!peek || peek.workspaceId !== st.w) throw new Error('This link is no longer valid')
        userId = peek.createdBy
      } else {
        const { requireUserCtx, requireWorkspaceAccessCtx } = await import('../guards')
        const { permissions } = await requireWorkspaceAccessCtx(ctx, workspaceId, 'any')
        if (!permissions.includes('channels')) throw new Error('Forbidden')
        userId = requireUserCtx(ctx).user.id
      }
      const handle = await confirmUploadPostPlatform(st)
      if (st.r) lf = await linkFlowBegin(st, req.cookies?.mos_cl, st.n)
      const { encryptToken } = await import('@/lib/crypto')
      const secretEnc = encryptToken(JSON.stringify({ uploadpost: true, user: st.u, platform: st.p }))
      const pass = await stampPassCredit(workspaceId, st.n)
      const externalId = `${st.u}:${st.p}`
      const parked = await prisma.socialAccount.findFirst({ where: { workspaceId, network: st.n, status: 'reconnect' }, select: { id: true } })
      if (parked) {
        await prisma.socialAccount.update({ where: { id: parked.id }, data: { handle, externalId, secretEnc, status: 'active', ...pass } })
      } else {
        await prisma.socialAccount.upsert({
          where: { workspaceId_network_handle: { workspaceId, network: st.n, handle } },
          create: { userId, workspaceId, network: st.n, handle, externalId, secretEnc, ...pass },
          update: { externalId, secretEnc, status: 'active', ...pass },
        })
      }
      if (lf) await markConnected(lf.req, handle)
      return { status: 307, redirect: lf ? doneUrl(true, st.n) : `${SITE_URL()}/workspace/${encodeURIComponent(workspaceId)}/connect?connected=${encodeURIComponent(st.n)}` }
    } catch (e) {
      console.error('[uploadpost] callback failed', e instanceof Error ? e.message : e)
      if (lf) await release(lf.req.id)
      if (linkMode || !ctx) return { status: 307, redirect: doneUrl(false) }
      return { status: 307, redirect: workspaceId ? `${SITE_URL()}/workspace/${encodeURIComponent(workspaceId)}/connect?error=1` : `${SITE_URL()}/workspace` }
    }
  }),
  xStart: route(async (ctx, req) => {
    const { requireUserCtx, requireWorkspaceAccessCtx } = await import('../guards')
    const workspaceId = String(req.query.workspaceId || '')
    try {
      const { permissions } = await requireWorkspaceAccessCtx(ctx, workspaceId, 'any')
      if (!permissions.includes('channels')) throw new Error('Forbidden')
      const userId = requireUserCtx(ctx).user.id
      const { loadPlatformCfg } = await import('./social')
      if (!(await loadPlatformCfg()).x?.enabled) throw new Error('X is disabled by the platform owner')
      const paywall = await channelPaywallRedirect(workspaceId, 'x')
      if (paywall) return { status: 307, redirect: paywall }
      const { xAuthorizeUrl } = await import('@/lib/publishing/x')
      return { status: 307, redirect: await xAuthorizeUrl(userId, workspaceId) }
    } catch (e) {
      console.error('[x] start failed', e instanceof Error ? e.message : e)
      return { status: 307, redirect: `${SITE_URL()}/workspace/${encodeURIComponent(workspaceId)}/connect?error=1` }
    }
  }),
  xCallback: route(async (ctx, req) => {
    const { requireUserCtx, requireWorkspaceAccessCtx } = await import('../guards')
    let workspaceId = ''
    try {
      const code = String(req.query.code || '')
      const state = String(req.query.state || '')
      if (!code || !state) throw new Error('Missing code')
      const { xExchange } = await import('@/lib/publishing/x')
      const r = await xExchange(state, code)
      workspaceId = r.w
      const { permissions } = await requireWorkspaceAccessCtx(ctx, workspaceId, 'any')
      if (!permissions.includes('channels')) throw new Error('Forbidden')
      const userId = requireUserCtx(ctx).user.id
      if (r.u !== userId) throw new Error('State does not match the signed-in user')
      const { encryptToken } = await import('@/lib/crypto')
      const secretEnc = encryptToken(JSON.stringify({ x: true, token: r.token, refreshToken: r.refreshToken, expiresAt: r.expiresAt, xUserId: r.xUserId }))
      const handle = `@${r.username.trim().toLowerCase()}`.slice(0, 100)
      const pass = await stampPassCredit(workspaceId, 'x')
      await prisma.socialAccount.upsert({
        where: { workspaceId_network_handle: { workspaceId, network: 'x', handle } },
        create: { userId, workspaceId, network: 'x', handle, externalId: r.xUserId, secretEnc, ...pass },
        update: { externalId: r.xUserId, secretEnc, status: 'active', ...pass },
      })
      return { status: 307, redirect: `${SITE_URL()}/workspace/${encodeURIComponent(workspaceId)}/connect?connected=x` }
    } catch (e) {
      console.error('[x] callback failed', e instanceof Error ? e.message : e)
      return { status: 307, redirect: workspaceId ? `${SITE_URL()}/workspace/${encodeURIComponent(workspaceId)}/connect?error=1` : `${SITE_URL()}/workspace` }
    }
  }),
  discordConnect: route(async (ctx, req) => {
    try {
      if (!ctx) return { status: 401, json: { error: 'Unauthorized' } }
      const user = ctx.user
      const { requireWorkspaceAccessCtx } = await import('../guards')
      const workspaceId = String((req.body?.workspaceId as string) || req.query.workspaceId || '')
      const chatRef = String((req.body?.chat as string) || '')
      const { permissions } = await requireWorkspaceAccessCtx(ctx, workspaceId, 'any')
      if (!permissions.includes('channels')) return { status: 403, json: { error: 'Forbidden' } }
      if (!chatRef.trim()) return { status: 400, json: { error: 'Send the channel link or channel ID' } }
      const { loadPlatformCfg } = await import('./social')
      if (!(await loadPlatformCfg()).discord?.enabled) return { status: 400, json: { error: 'Discord is disabled by the platform owner' } }
      const paywall = await channelPaywallRedirect(workspaceId, 'discord')
      if (paywall) return { status: 402, json: { error: 'Channel pass required', paywall: 'discord' } }
      const { discordVerifyChannel } = await import('@/lib/publishing/discord')
      let chan
      try {
        chan = await discordVerifyChannel(chatRef)
      } catch (e) {
        return { status: 400, json: { error: e instanceof Error ? e.message : 'Could not verify the channel' } }
      }
      const { encryptToken } = await import('@/lib/crypto')
      const secretEnc = encryptToken(JSON.stringify({ discordBot: true, channelId: chan.channelId }))
      const handle = `#${chan.name}`.trim().toLowerCase().slice(0, 100)
      const pass = await stampPassCredit(workspaceId, 'discord')
      await prisma.socialAccount.upsert({
        where: { workspaceId_network_handle: { workspaceId, network: 'discord', handle } },
        create: { userId: user.id, workspaceId, network: 'discord', handle, externalId: chan.channelId, secretEnc, ...pass },
        update: { externalId: chan.channelId, secretEnc, status: 'active', ...pass },
      })
      return { status: 200, json: { ok: true, handle } }
    } catch (e) {
      console.error('[discord] connect failed', e instanceof Error ? e.message : e)
      return { status: 500, json: { error: 'Could not connect Discord, try again' } }
    }
  }),
  telegramConnect: route(async (ctx, req) => {
    try {
      if (!ctx) return { status: 401, json: { error: 'Unauthorized' } }
      const user = ctx.user
      const { requireWorkspaceAccessCtx } = await import('../guards')
      const workspaceId = String((req.body?.workspaceId as string) || req.query.workspaceId || '')
      const chatRef = String((req.body?.chat as string) || '')
      const { permissions } = await requireWorkspaceAccessCtx(ctx, workspaceId, 'any')
      if (!permissions.includes('channels')) return { status: 403, json: { error: 'Forbidden' } }
      if (!chatRef.trim()) return { status: 400, json: { error: 'Send the channel @username or t.me link' } }
      const { loadPlatformCfg } = await import('./social')
      if (!(await loadPlatformCfg()).telegram?.enabled) return { status: 400, json: { error: 'Telegram is disabled by the platform owner' } }
      const paywall = await channelPaywallRedirect(workspaceId, 'telegram')
      if (paywall) return { status: 402, json: { error: 'Channel pass required', paywall: 'telegram' } }
      const { telegramVerifyChat } = await import('@/lib/publishing/telegram')
      let chat
      try {
        chat = await telegramVerifyChat(chatRef)
      } catch (e) {
        return { status: 400, json: { error: e instanceof Error ? e.message : 'Could not verify the channel' } }
      }
      const { encryptToken } = await import('@/lib/crypto')
      const secretEnc = encryptToken(JSON.stringify({ telegram: true, chatId: chat.chatId }))
      const handle = (chat.username ? `@${chat.username}` : chat.title).trim().toLowerCase().slice(0, 100)
      const pass = await stampPassCredit(workspaceId, 'telegram')
      await prisma.socialAccount.upsert({
        where: { workspaceId_network_handle: { workspaceId, network: 'telegram', handle } },
        create: { userId: user.id, workspaceId, network: 'telegram', handle, externalId: chat.chatId, secretEnc, ...pass },
        update: { externalId: chat.chatId, secretEnc, status: 'active', ...pass },
      })
      return { status: 200, json: { ok: true, handle } }
    } catch (e) {
      console.error('[telegram] connect failed', e instanceof Error ? e.message : e)
      return { status: 500, json: { error: 'Could not connect Telegram, try again' } }
    }
  }),
  mastodonStart: route(async (ctx, req) => {
    const { requireUserCtx, requireWorkspaceAccessCtx } = await import('../guards')
    const workspaceId = String(req.query.workspaceId || '')
    const back = (q: string) => ({ status: 307, redirect: `${SITE_URL()}/workspace/${encodeURIComponent(workspaceId)}/connect?${q}` })
    try {
      const { permissions } = await requireWorkspaceAccessCtx(ctx, workspaceId, 'any')
      if (!permissions.includes('channels')) throw new Error('Forbidden')
      const userId = requireUserCtx(ctx).user.id
      const { loadPlatformCfg } = await import('./social')
      if (!(await loadPlatformCfg()).mastodon.enabled) throw new Error('Mastodon is disabled by the platform owner')
      const paywall = await channelPaywallRedirect(workspaceId, 'mastodon')
      if (paywall) return { status: 307, redirect: paywall }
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
    let lf: LinkFlow | null = null
    let linkMode = false
    try {
      const code = String(req.query.code || '')
      const state = String(req.query.state || '')
      if (!code || !state) throw new Error('Missing code')
      const { mastodonExchange } = await import('@/lib/publishing/mastodon')
      const r = await mastodonExchange(state, code)
      workspaceId = r.w
      linkMode = !!(r as { r?: string }).r
      lf = await linkFlowBegin(r as { r?: string; k?: string; w?: string }, req.cookies?.mos_cl, 'mastodon')
      let userId: string
      if (lf) {
        userId = lf.userId
        workspaceId = lf.workspaceId
      } else {
        const { permissions } = await requireWorkspaceAccessCtx(ctx, workspaceId, 'any')
        if (!permissions.includes('channels')) throw new Error('Forbidden')
        userId = requireUserCtx(ctx).user.id
        if (r.u !== userId) throw new Error('State does not match the signed-in user')
      }
      const handle = `${r.username.split('@')[0]}@${r.i}`.toLowerCase()
      const { encryptToken } = await import('@/lib/crypto')
      const secretEnc = encryptToken(JSON.stringify({ mastodon: true, instance: r.i, token: r.token }))
      const pass = await stampPassCredit(workspaceId, 'mastodon')
      await prisma.socialAccount.upsert({
        where: { workspaceId_network_handle: { workspaceId, network: 'mastodon', handle } },
        create: { userId, workspaceId, network: 'mastodon', handle, externalId: r.accountId, secretEnc, ...pass },
        update: { externalId: r.accountId, secretEnc, status: 'active', ...pass },
      })
      if (lf) await markConnected(lf.req, handle)
      return { status: 307, redirect: lf ? doneUrl(true, 'mastodon') : `${SITE_URL()}/workspace/${encodeURIComponent(workspaceId)}/connect?connected=mastodon` }
    } catch (e) {
      console.error('[mastodon] callback failed', e instanceof Error ? e.message : e)
      if (lf) await release(lf.req.id)
      if (linkMode || !ctx) return { status: 307, redirect: doneUrl(false) }
      return { status: 307, redirect: workspaceId ? `${SITE_URL()}/workspace/${encodeURIComponent(workspaceId)}/connect?error=1` : `${SITE_URL()}/workspace` }
    }
  }),
  paymentsWebhook: (async (ctx: unknown, req: unknown) => (await import('./webhook')).webhookHandlers.paymob(ctx as never, req as never)) as unknown as Handler,
  paymentsStripeWebhook: (async (ctx: unknown, req: unknown) => (await import('./webhook')).webhookHandlers.stripe(ctx as never, req as never)) as unknown as Handler,
  paymentsPolarWebhook: (async (ctx: unknown, req: unknown) => (await import('./webhook')).webhookHandlers.polar(ctx as never, req as never)) as unknown as Handler,
  paymentsXpayWebhook: (async (ctx: unknown, req: unknown) => (await import('./webhook')).webhookHandlers.xpay(ctx as never, req as never)) as unknown as Handler,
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
    if (req.body?.remove === true) {
      await prisma.fcmToken.deleteMany({ where: { token, userId: ctx.user.id } })
      return { status: 200, json: { ok: true } }
    }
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

      if (provider === 'xpay') {
        const { createXpayCheckout } = await import('@/lib/payments/xpay')
        const billingCycle = (req.body?.billingCycle as string) === 'annual' ? 'annual' : 'monthly'
        const amountEgp = billingCycle === 'annual' ? (planRow.priceEgpAnnual ?? planRow.priceEgp) : planRow.priceEgp
        if (!amountEgp) return { status: 400, json: { error: 'This plan is free' } }
        const workspaceId = (req.body?.workspaceId as string) || ''
        const back = workspaceId
          ? `${SITE_URL()}/workspace/${workspaceId}/settings?tab=billing`
          : `${SITE_URL()}/workspace`
        const { checkoutUrl, sessionId } = await createXpayCheckout({
          planName,
          billingCycle,
          amountEgp,
          userId: user.id,
          userEmail: user.email ?? undefined,
          successUrl: `${back}&payment=success`,
          webhookUrl: `${SITE_URL()}/api/payments/webhook/xpay`,
        })
        const existingSub = await prisma.subscription.findFirst({
          where: { userId: user.id, status: { in: ['active', 'pending'] } },
        })
        const subData = {
          planId: planRow.id,
          status: 'pending',
          paymentProvider: 'xpay',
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

  // Per-channel billing: status of every connected channel's pass.
  channelBillingStatus: route(async (ctx, req) => {
    try {
      if (!ctx) return { status: 401, json: { error: 'Unauthorized' } }
      const { requireWorkspaceAccessCtx } = await import('../guards')
      const workspaceId = String(req.query.workspaceId || '')
      await requireWorkspaceAccessCtx(ctx, workspaceId, 'any')
      const { listWorkspaceChannelBilling } = await import('@/lib/billing/channels')
      const data = await listWorkspaceChannelBilling(workspaceId)
      return { status: 200, json: data }
    } catch (err) {
      console.error('channel billing status error:', err)
      return { status: 500, json: { error: err instanceof Error ? err.message : 'Failed' } }
    }
  }),

  // Per-channel billing: one itemized XPay checkout renewing every connected
  // channel in the workspace for 30 days (manual renew; recomputed at checkout).
  channelBillingCheckout: route(async (ctx, req) => {
    try {
      if (!ctx) return { status: 401, json: { error: 'Unauthorized' } }
      const user = ctx.user
      const { requireWorkspaceAccessCtx } = await import('../guards')
      const workspaceId = String((req.body?.workspaceId as string) || req.query.workspaceId || '')
      const { permissions } = await requireWorkspaceAccessCtx(ctx, workspaceId, 'any')
      if (!permissions.includes('channels')) return { status: 403, json: { error: 'Forbidden' } }

      const { listWorkspaceChannelBilling, CHANNEL_PASS_DAYS, priceForNetwork } = await import('@/lib/billing/channels')
      const billing = await listWorkspaceChannelBilling(workspaceId)
      if (!billing.pricesKnown) return { status: 400, json: { error: 'Channel prices are not configured yet (Admin > Settings).' } }
      // Selection model: the pay sheet sends exactly what the user ticked -
      // prospective networks (pay-before-connect) as `networks` and connected
      // unpaid accounts to renew as `accountIds`. `network` is the legacy
      // single-network form. With no selection at all (Settings > Billing),
      // bill every connected channel whose pass is not currently active.
      const newNetworks = Array.isArray(req.body?.networks)
        ? (req.body.networks as unknown[]).map((x) => String(x).trim().toLowerCase()).filter(Boolean)
        : []
      const legacyNetwork = String((req.body?.network as string) || '').trim().toLowerCase()
      if (legacyNetwork && !newNetworks.includes(legacyNetwork)) newNetworks.push(legacyNetwork)
      const accountIds = Array.isArray(req.body?.accountIds) ? (req.body.accountIds as unknown[]).map((x) => String(x)) : []

      const items: { accountId?: string; network: string; handle?: string; priceEgp: number }[] = []
      if (!newNetworks.length && !accountIds.length) {
        items.push(...billing.channels
          .filter((c) => c.status === 'active' && !c.paid && c.priceEgp > 0)
          .map((c) => ({ accountId: c.accountId, network: c.network, handle: c.handle, priceEgp: c.priceEgp })))
      } else {
        for (const c of billing.channels) {
          if (accountIds.includes(c.accountId) && c.status === 'active' && !c.paid && c.priceEgp > 0) {
            items.push({ accountId: c.accountId, network: c.network, handle: c.handle, priceEgp: c.priceEgp })
          }
        }
        for (const n of [...new Set(newNetworks)]) {
          const price = priceForNetwork(billing.prices, n)
          if (price <= 0) return { status: 400, json: { error: 'No price configured for this network.' } }
          items.push({ network: n, priceEgp: price })
        }
      }
      if (!items.length) return { status: 400, json: { error: 'No billable connected channels in this workspace.' } }

      const ws = await prisma.workspace.findUnique({ where: { id: workspaceId }, select: { name: true } })
      const { createXpayChannelCheckout } = await import('@/lib/payments/xpay')
      const { checkoutUrl, sessionId, totalEgp } = await createXpayChannelCheckout({
        workspaceName: ws?.name || 'workspace',
        items,
        userId: user.id,
        userEmail: user.email ?? undefined,
        workspaceId,
        successUrl: items.some((i) => !i.accountId) ? `${SITE_URL()}/workspace/${workspaceId}/connect?paid=1` : `${SITE_URL()}/workspace/${workspaceId}/settings?tab=billing&payment=success`,
        webhookUrl: `${SITE_URL()}/api/payments/webhook/xpay`,
      })

      await prisma.payment.create({
        data: {
          userId: user.id,
          provider: 'xpay',
          orderId: sessionId,
          amountEgp: totalEgp,
          currency: 'EGP',
          status: 'pending',
          metadata: {
            kind: 'channel_renew',
            workspace_id: workspaceId,
            days: CHANNEL_PASS_DAYS,
            channels: items,
          },
        },
      })
      return { status: 200, json: { checkoutUrl, totalEgp, channels: items.length } }
    } catch (err) {
      console.error('channel billing checkout error:', err)
      return { status: 500, json: { error: err instanceof Error ? err.message : 'Checkout failed' } }
    }
  }),
}
