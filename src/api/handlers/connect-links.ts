import crypto from 'crypto'
import { prisma } from '@/lib/prisma'
import { requireUserCtx, requireWorkspaceAccessCtx, assertWorkspaceWritable } from '../guards'
import {
  LINK_TTL_MS, NETWORK_LABEL, isLinkNetwork, newToken, hashToken, linkUrl, limit, findUsable,
  networkAvailable, hasPaidPass, assertPublicHost, connectPasted, RateLimited,
} from '@/lib/connect-links'
import type { ApiCtx } from '../context'
import type { Handler } from '../rpc'


const MAX_ACTIVE_PER_WORKSPACE = 20
/** Networks with no native connector: they only work through Upload-Post. */
const UPLOAD_POST_ONLY = new Set(['facebook', 'instagram', 'tiktok', 'threads', 'youtube', 'pinterest', 'reddit', 'twitch', 'wordpress', 'hashnode', 'devto', 'lemmy'])

export type ConnectLinkStatus = 'active' | 'used' | 'expired' | 'revoked'
export interface ConnectLinkRow {
  id: string
  network: string
  status: ConnectLinkStatus
  createdAt: string
  expiresAt: string
  usedAt: string | null
  connectedHandle: string | null
}

async function managerOf(ctx: ApiCtx | null, workspaceId: string) {
  const { permissions } = await requireWorkspaceAccessCtx(ctx, workspaceId, 'any')
  if (!permissions.includes('channels')) throw new Error('Forbidden')
  await assertWorkspaceWritable(ctx, workspaceId)
  return requireUserCtx(ctx).user.id
}

function statusOf(r: { usedAt: Date | null; revokedAt: Date | null; expiresAt: Date }): ConnectLinkStatus {
  if (r.usedAt) return 'used'
  if (r.revokedAt) return 'revoked'
  if (r.expiresAt.getTime() <= Date.now()) return 'expired'
  return 'active'
}

// ---------------- agency side (signed in, admin/manager) ----------------

export async function createConnectLink(ctx: ApiCtx | null, workspaceId: string, network: string) {
  const userId = await managerOf(ctx, String(workspaceId))
  const net = String(network || '')
  if (!isLinkNetwork(net)) throw new Error('This channel cannot be requested yet')
  if (!(await networkAvailable(net))) throw new Error('This channel is not available right now')
  if (UPLOAD_POST_ONLY.has(net)) {
    const { uploadPostServes } = await import('@/lib/publishing/uploadpost-connect')
    if (!(await uploadPostServes(net))) throw new Error('This channel is not available right now')
  }
  // Pay first: the request button only exists for channels whose pass is already paid.
  if (!(await hasPaidPass(workspaceId, net))) throw new Error('Pay for this channel first, then request access')
  if (net === 'linkedin_page') {
    const active = await prisma.socialAccount.count({ where: { workspaceId, network: 'linkedin_page', status: 'active' } })
    if (active > 0) throw new Error('A LinkedIn Page is already connected')
  }
  const now = new Date()
  const open = await prisma.channelAccessRequest.count({ where: { workspaceId, usedAt: null, revokedAt: null, expiresAt: { gt: now } } })
  if (open >= MAX_ACTIVE_PER_WORKSPACE) throw new Error('Too many open links. Revoke some first.')
  // One live link per channel: a new one replaces the old one.
  await prisma.channelAccessRequest.updateMany({ where: { workspaceId, network: net, usedAt: null, revokedAt: null, expiresAt: { gt: now } }, data: { revokedAt: now } })
  const token = newToken()
  const row = await prisma.channelAccessRequest.create({
    data: { workspaceId, createdBy: userId, network: net, tokenHash: hashToken(token), expiresAt: new Date(now.getTime() + LINK_TTL_MS) },
  })
  console.warn('[security]', 'connect_link_created', JSON.stringify({ request: row.id, network: net }))
  // The only moment the token exists in clear text.
  return { id: row.id, url: linkUrl(token), expiresAt: row.expiresAt.toISOString(), network: net }
}

export async function listConnectLinks(ctx: ApiCtx | null, workspaceId: string): Promise<ConnectLinkRow[]> {
  const { permissions } = await requireWorkspaceAccessCtx(ctx, String(workspaceId), 'any')
  if (!permissions.includes('channels')) return []
  const rows = await prisma.channelAccessRequest.findMany({
    where: { workspaceId, createdAt: { gt: new Date(Date.now() - 7 * 86400_000) } },
    orderBy: { createdAt: 'desc' },
    take: 30,
  })
  return rows.map((r) => ({
    id: r.id, network: r.network, status: statusOf(r), createdAt: r.createdAt.toISOString(), expiresAt: r.expiresAt.toISOString(),
    usedAt: r.usedAt ? r.usedAt.toISOString() : null, connectedHandle: r.connectedHandle,
  }))
}

export async function revokeConnectLink(ctx: ApiCtx | null, workspaceId: string, id: string) {
  await managerOf(ctx, String(workspaceId))
  const r = await prisma.channelAccessRequest.updateMany({ where: { id: String(id), workspaceId: String(workspaceId), usedAt: null, revokedAt: null }, data: { revokedAt: new Date() } })
  console.warn('[security]', 'connect_link_revoked', JSON.stringify({ request: String(id), count: r.count }))
  return { ok: true }
}

// ---------------- public side (no session; token is the credential) ----------------

const INVALID = { valid: false as const }

/** What the client page may know: workspace name, network, expiry. Nothing else. */
export async function connectLinkInfo(_ctx: ApiCtx | null, token: string, ip: string) {
  try {
    await limit(String(ip || ''), undefined, 'i')
    const req = await findUsable(String(token || ''), String(ip || ''))
    if (!req) return INVALID
    await limit(String(ip || ''), hashToken(token), 'i')
    const ws = await prisma.workspace.findUnique({ where: { id: req.workspaceId }, select: { name: true } })
    if (!ws) return INVALID
    const paid = await hasPaidPass(req.workspaceId, req.network)
    const avail = await networkAvailable(req.network)
    if (!paid || !avail) return INVALID
    await prisma.channelAccessRequest.update({ where: { id: req.id }, data: { lastViewedAt: new Date() } }).catch(() => {})
    const viaUploadPost = await (await import('@/lib/publishing/uploadpost-connect')).uploadPostServes(req.network)
    return { valid: true as const, via: viaUploadPost ? ('uploadpost' as const) : ('native' as const), network: req.network, networkName: NETWORK_LABEL[req.network] || req.network, workspaceName: ws.name, expiresAt: req.expiresAt.toISOString() }
  } catch (e) {
    if (e instanceof RateLimited) return { valid: false as const, limited: true }
    throw e
  }
}

/** Begin the provider sign-in. Returns the provider URL plus the browser nonce the Next route stores as an httpOnly cookie. */
export async function connectLinkStart(_ctx: ApiCtx | null, token: string, ip: string, input: { instance?: string } | null) {
  try {
    await limit(String(ip || ''), undefined, 's')
    const req = await findUsable(String(token || ''), String(ip || ''))
    if (!req) return { ok: false as const, error: 'invalid' }
    await limit(String(ip || ''), hashToken(token), 's', 12)
    if (!(await hasPaidPass(req.workspaceId, req.network)) || !(await networkAvailable(req.network))) return { ok: false as const, error: 'invalid' }
    const nonce = crypto.randomBytes(16).toString('hex')
    const extra = { r: req.id, k: hashToken(nonce) }
    const { workspaceId, createdBy: userId, network } = req
    let url = ''
    const { uploadPostServes, beginUploadPostConnect } = await import('@/lib/publishing/uploadpost-connect')
    if (await uploadPostServes(network)) {
      // Upload-Post serves this network: the client connects their own account on
      // Upload-Post's single-use page, and the callback records the channel.
      const site = (process.env.NEXT_PUBLIC_APP_URL || 'https://marktos.online').replace(/\/$/, '')
      const ws = await prisma.workspace.findUnique({ where: { id: workspaceId }, select: { name: true } })
      url = await beginUploadPostConnect({
        workspaceId,
        network,
        workspaceName: ws?.name,
        redirectUrl: `${site}/api/social/uploadpost/callback`,
        logoUrl: `${site}/brand/png/marketos-mark-dark-512.png`,
        extra,
      })
    } else if (network === 'linkedin') {
      const { linkedinAuthorizeUrl } = await import('@/lib/publishing/linkedin')
      url = await linkedinAuthorizeUrl(userId, workspaceId, extra)
    } else if (network === 'slack') {
      const { chatAuthorizeUrl } = await import('@/lib/publishing/chatwebhooks')
      url = await chatAuthorizeUrl('slack', userId, workspaceId, extra)
    } else if (network === 'mastodon') {
      const { cleanInstance, mastodonAuthorizeUrl } = await import('@/lib/publishing/mastodon')
      let instance: string
      try { instance = cleanInstance(String(input?.instance || '')) } catch { return { ok: false as const, error: 'instance' } }
      try { await assertPublicHost(instance) } catch { return { ok: false as const, error: 'instance' } }
      url = await mastodonAuthorizeUrl(instance, userId, workspaceId, extra)
    } else if (network === 'linkedin_page') {
      const { postizCreds, postizConnectLink, listIntegrations } = await import('@/lib/publishing/postiz')
      const creds = await postizCreds()
      if (!creds) return { ok: false as const, error: 'unavailable' }
      const active = await prisma.socialAccount.count({ where: { workspaceId, network: 'linkedin_page', status: 'active' } })
      if (active > 0) return { ok: false as const, error: 'invalid' }
      const known = (await listIntegrations(creds)).map((i) => String(i.id || '')).filter(Boolean)
      const state = crypto.randomBytes(18).toString('hex')
      await prisma.oauthKv.create({ data: { kind: 'postiz-page-state', key: state, value: JSON.stringify({ ...extra, u: userId, w: workspaceId, known }), expiresAt: new Date(Date.now() + 55 * 60_000) } })
      const site = (process.env.NEXT_PUBLIC_APP_URL || 'https://marktos.online').replace(/\/$/, '')
      url = await postizConnectLink(creds, 'linkedin-page', `${site}/api/social/linkedin_page/callback?state=${state}`)
    } else {
      return { ok: false as const, error: 'paste' }
    }
    return { ok: true as const, url, nonce }
  } catch (e) {
    if (e instanceof RateLimited) return { ok: false as const, error: 'limited' }
    console.error('[connect-link] start failed', e instanceof Error ? e.message : e)
    if (e instanceof Error && /allows 2 profiles|plan limit/i.test(e.message)) {
      // The platform's Upload-Post plan is full. Tell the manager; the client just sees "try later".
      try {
        const rq = await findUsable(String(token || ''), String(ip || ''))
        if (rq) {
          const { createNotification } = await import('@/lib/notifications/create')
          await createNotification({
            userId: rq.createdBy,
            type: 'CHANNEL_CLIENT_CONNECTED',
            title: 'A client could not connect: channel limit reached',
            body: 'The platform connection limit is full. Contact support so it can be raised, then send the link again.',
            link: `/workspace/${rq.workspaceId}/connect`,
            ar: { title: 'عميلك مقدرش يربط: وصلنا للحد الأقصى للقنوات', body: 'حد الربط على المنصة ممتلئ. كلّم الدعم لرفعه وبعدين ابعت اللينك تاني.' },
          })
        }
      } catch { /* best effort */ }
      return { ok: false as const, error: 'capacity' }
    }
    return { ok: false as const, error: 'failed' }
  }
}

/** Networks with no OAuth screen: the client pastes a channel or an app password. */
export async function connectLinkSubmit(_ctx: ApiCtx | null, token: string, ip: string, input: { chat?: string; handle?: string; appPassword?: string } | null) {
  try {
    await limit(String(ip || ''), undefined, 's')
    const req = await findUsable(String(token || ''), String(ip || ''))
    if (!req) return { ok: false as const, error: 'invalid' }
    await limit(String(ip || ''), hashToken(token), 's', 8)
    if (!(await networkAvailable(req.network))) return { ok: false as const, error: 'invalid' }
    try {
      const handle = await connectPasted(req, input || {})
      return { ok: true as const, handle }
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'failed'
      if (msg === 'This link is no longer valid' || msg === 'No paid pass') return { ok: false as const, error: 'invalid' }
      // Provider messages here are user-facing verification hints (never contain secrets).
      return { ok: false as const, error: 'verify', message: msg.slice(0, 200) }
    }
  } catch (e) {
    if (e instanceof RateLimited) return { ok: false as const, error: 'limited' }
    console.error('[connect-link] submit failed', e instanceof Error ? e.message : e)
    return { ok: false as const, error: 'failed' }
  }
}

export const connectLinksHandlers: Record<string, Handler> = {
  createConnectLink: createConnectLink as unknown as Handler,
  listConnectLinks: listConnectLinks as unknown as Handler,
  revokeConnectLink: revokeConnectLink as unknown as Handler,
  connectLinkInfo: connectLinkInfo as unknown as Handler,
  connectLinkStart: connectLinkStart as unknown as Handler,
  connectLinkSubmit: connectLinkSubmit as unknown as Handler,
}

