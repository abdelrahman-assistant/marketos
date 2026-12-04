import crypto from 'crypto'
import { prisma } from '@/lib/prisma'

/**
 * REQUEST ACCESS (client connect links)
 *
 * An agency sends a client a link; the client connects their own channel into
 * the agency's workspace without having a MarketOS account.
 *
 * Security model:
 *  - The token is 256 bits of randomness. Only its SHA-256 is stored, so a
 *    database read never yields a working link. It is shown to the agency once.
 *  - One link = one network = one connection. It lives 24 hours, dies the
 *    moment a channel is connected, and the agency can revoke it any time.
 *  - The workspace is always read from the stored request row, never from the
 *    URL or the request body.
 *  - A link can only start a connection. It cannot read anything from the
 *    workspace, list channels, or touch content. The public info call returns
 *    just the workspace name, the network and the expiry.
 *  - Invalid, expired, used and revoked links all look the same to the caller.
 *  - OAuth flows carry the request id plus a one-time browser nonce (httpOnly
 *    cookie) in the state, so a callback URL cannot be replayed from another
 *    browser.
 *  - Redis rate limits per IP and per token; repeated invalid tokens lock the IP out.
 *  - Provider tokens are encrypted with the app key and never returned to anyone.
 */

export const LINK_NETWORKS = ['linkedin', 'linkedin_page', 'mastodon', 'slack', 'discord', 'telegram', 'bluesky', 'facebook', 'instagram', 'tiktok', 'threads', 'youtube', 'pinterest', 'reddit', 'twitch', 'wordpress', 'hashnode', 'devto', 'lemmy'] as const
export type LinkNetwork = (typeof LINK_NETWORKS)[number]
export const LINK_TTL_MS = 24 * 60 * 60 * 1000
const TOKEN_RE = /^[A-Za-z0-9_-]{43}$/

export const NETWORK_LABEL: Record<string, string> = {
  linkedin: 'LinkedIn', linkedin_page: 'LinkedIn Page', mastodon: 'Mastodon', slack: 'Slack', discord: 'Discord', telegram: 'Telegram', bluesky: 'Bluesky',
  facebook: 'Facebook', instagram: 'Instagram', tiktok: 'TikTok', threads: 'Threads', youtube: 'YouTube', pinterest: 'Pinterest', reddit: 'Reddit', twitch: 'Twitch', wordpress: 'WordPress', hashnode: 'Hashnode', devto: 'DEV Community', lemmy: 'Lemmy',
}

export function newToken(): string {
  return crypto.randomBytes(32).toString('base64url')
}
export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex')
}
export function isLinkNetwork(n: string): n is LinkNetwork {
  return (LINK_NETWORKS as readonly string[]).includes(n)
}
const siteUrl = () => (process.env.NEXT_PUBLIC_APP_URL || 'https://marktos.online').replace(/\/$/, '')
export const linkUrl = (token: string) => `${siteUrl()}/connect/${token}`

function secLog(event: string, detail: Record<string, string | number | undefined> = {}) {
  console.warn('[security]', event, JSON.stringify(detail))
}

// ---------- rate limiting (Redis, fixed window) ----------

async function hit(key: string, max: number, windowSec: number): Promise<boolean> {
  const { redis } = await import('@/lib/redis')
  const n = await redis.incr(key)
  if (n === 1) await redis.expire(key, windowSec)
  return n <= max
}

export class RateLimited extends Error {
  constructor() { super('rate_limited') }
}

/** Per-IP and (when known) per-token ceilings. Fails closed if Redis is down. */
export async function limit(ip: string, tokenHash?: string, bucket = 'g', tokenMax = 40): Promise<void> {
  try {
    const who = (ip || 'unknown').slice(0, 64)
    if (!(await hit(`cl:ip:${bucket}:${who}`, bucket === 's' ? 12 : 60, 600))) { secLog('connect_link_rate_ip', { bucket }); throw new RateLimited() }
    if (tokenHash && !(await hit(`cl:t:${bucket}:${tokenHash.slice(0, 24)}`, tokenMax, 600))) { secLog('connect_link_rate_token', { bucket }); throw new RateLimited() }
  } catch (e) {
    if (e instanceof RateLimited) throw e
    secLog('connect_link_limiter_down')
    throw new RateLimited()
  }
}

async function badAttemptsExceeded(ip: string): Promise<boolean> {
  try {
    const { redis } = await import('@/lib/redis')
    return Number((await redis.get(`cl:bad:${(ip || 'unknown').slice(0, 64)}`)) || 0) >= 10
  } catch { return true }
}
async function noteBad(ip: string): Promise<void> {
  try { await hit(`cl:bad:${(ip || 'unknown').slice(0, 64)}`, 10, 900) } catch { /* limiter down: next call fails closed */ }
}

// ---------- link lookup / validity ----------

type ReqRow = NonNullable<Awaited<ReturnType<typeof prisma.channelAccessRequest.findUnique>>>

async function creatorStillAllowed(workspaceId: string, userId: string): Promise<boolean> {
  const ws = await prisma.workspace.findUnique({ where: { id: workspaceId }, select: { ownerId: true, deletedAt: true, suspendedByAdmin: true, archivedAt: true } })
  if (!ws || ws.deletedAt || ws.suspendedByAdmin || ws.archivedAt) return false
  const u = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, suspendedAt: true } })
  if (!u || u.suspendedAt) return false
  if (ws.ownerId === userId) return true
  const m = await prisma.workspaceMember.findFirst({ where: { workspaceId, userId, role: { in: ['admin', 'manager'] }, acceptedAt: { not: null } }, select: { id: true } })
  return !!m
}

function usable(r: ReqRow): boolean {
  return !r.usedAt && !r.revokedAt && r.expiresAt.getTime() > Date.now()
}

/** Returns the live request for a token, or null for anything invalid. Counts misses toward an IP lockout. */
export async function findUsable(token: string, ip: string): Promise<ReqRow | null> {
  if (await badAttemptsExceeded(ip)) throw new RateLimited()
  const fail = async () => { await noteBad(ip); return null }
  if (!TOKEN_RE.test(String(token || ''))) return fail()
  const r = await prisma.channelAccessRequest.findUnique({ where: { tokenHash: hashToken(token) } })
  if (!r || !usable(r)) return fail()
  if (!(await creatorStillAllowed(r.workspaceId, r.createdBy))) return fail()
  return r
}

export async function networkAvailable(network: string): Promise<boolean> {
  const { loadPlatformCfg } = await import('@/api/handlers/social')
  const cfg = await loadPlatformCfg()
  return (cfg[network]?.enabled ?? true) === true
}

export async function hasPaidPass(workspaceId: string, network: string): Promise<boolean> {
  const { channelConnectPaidUntil } = await import('@/lib/billing/channels')
  return (await channelConnectPaidUntil(workspaceId, network)) !== null
}

// ---------- completing a connection ----------

/** Atomically kill the link. Exactly one caller can win. */
export async function claim(requestId: string): Promise<void> {
  const r = await prisma.channelAccessRequest.updateMany({
    where: { id: requestId, usedAt: null, revokedAt: null, expiresAt: { gt: new Date() } },
    data: { usedAt: new Date() },
  })
  if (r.count !== 1) throw new Error('This link is no longer valid')
}
/** Give the link back when saving failed after the claim (nothing was connected). */
export async function release(requestId: string): Promise<void> {
  await prisma.channelAccessRequest.updateMany({ where: { id: requestId, connectedHandle: null }, data: { usedAt: null } }).catch(() => {})
}

export async function markConnected(req: { id: string; workspaceId: string; createdBy: string; network: string }, handle: string): Promise<void> {
  await prisma.channelAccessRequest.update({ where: { id: req.id }, data: { connectedHandle: handle.slice(0, 120) } }).catch(() => {})
  secLog('connect_link_used', { request: req.id, network: req.network })
  try {
    const ws = await prisma.workspace.findUnique({ where: { id: req.workspaceId }, select: { name: true, ownerId: true } })
    const label = NETWORK_LABEL[req.network] || req.network
    const { createNotification } = await import('@/lib/notifications/create')
    const targets = new Set([req.createdBy, ws?.ownerId].filter(Boolean) as string[])
    for (const userId of targets) {
      await createNotification({
        userId,
        type: 'CHANNEL_CLIENT_CONNECTED',
        title: `Your client connected ${label}`,
        body: `${ws?.name || 'Workspace'}: ${label} ${handle}`.slice(0, 200),
        link: `/workspace/${req.workspaceId}/connect`,
        ar: { title: `عميلك ربط ${label}`, body: `${ws?.name || 'مساحة العمل'}: ${label} ${handle}`.slice(0, 200) },
      })
    }
  } catch { /* the connection is already saved */ }
}

export interface LinkFlow { req: ReqRow; userId: string; workspaceId: string }

/**
 * OAuth callback side. `st` is the state row the provider round trip carried.
 * Returns null when the state is not a client-link flow (normal signed-in flow).
 * Once a state carries a request id it is NEVER treated as a session flow.
 */
export async function linkFlowBegin(st: { r?: string; k?: string; w?: string }, nonce: string | undefined, network: string): Promise<LinkFlow | null> {
  if (!st || !st.r) return null
  const okNonce = (() => {
    if (!nonce || !st.k) return false
    const a = Buffer.from(hashToken(nonce)), b = Buffer.from(String(st.k))
    return a.length === b.length && crypto.timingSafeEqual(a, b)
  })()
  if (!okNonce) { secLog('connect_link_nonce_mismatch', { network }); throw new Error('Browser mismatch') }
  const req = await prisma.channelAccessRequest.findUnique({ where: { id: String(st.r) } })
  if (!req || !usable(req) || req.network !== network || req.workspaceId !== st.w) throw new Error('This link is no longer valid')
  if (!(await creatorStillAllowed(req.workspaceId, req.createdBy))) throw new Error('This link is no longer valid')
  if (!(await hasPaidPass(req.workspaceId, network))) throw new Error('No paid pass')
  await claim(req.id)
  return { req, userId: req.createdBy, workspaceId: req.workspaceId }
}

export const doneUrl = (ok: boolean, network?: string) => `${siteUrl()}/connect/done?s=${ok ? 'ok' : 'error'}${network ? `&n=${encodeURIComponent(network)}` : ''}`

// ---------- paste-based networks (Telegram, Discord channel, Bluesky app password) ----------

export async function connectPasted(req: ReqRow, input: { chat?: string; handle?: string; appPassword?: string }): Promise<string> {
  const { encryptToken } = await import('@/lib/crypto')
  const { consumeChannelPassCredit } = await import('@/lib/billing/channels')
  const { workspaceId, createdBy: userId, network } = req
  let handle = ''
  let externalId: string | null = null
  let secretEnc = ''
  if (network === 'telegram') {
    const chatRef = String(input.chat || '').trim().slice(0, 300)
    if (!chatRef) throw new Error('Send the channel @username or t.me link')
    const { telegramVerifyChat } = await import('@/lib/publishing/telegram')
    const chat = await telegramVerifyChat(chatRef)
    handle = (chat.username ? `@${chat.username}` : chat.title).trim().toLowerCase().slice(0, 100)
    externalId = chat.chatId
    secretEnc = encryptToken(JSON.stringify({ telegram: true, chatId: chat.chatId }))
  } else if (network === 'discord') {
    const chatRef = String(input.chat || '').trim().slice(0, 300)
    if (!chatRef) throw new Error('Send the channel link or channel ID')
    const { discordVerifyChannel } = await import('@/lib/publishing/discord')
    const chan = await discordVerifyChannel(chatRef)
    handle = `#${chan.name}`.trim().toLowerCase().slice(0, 100)
    externalId = chan.channelId
    secretEnc = encryptToken(JSON.stringify({ discordBot: true, channelId: chan.channelId }))
  } else if (network === 'bluesky') {
    const h = String(input.handle || '').trim().replace(/^@/, '').toLowerCase().slice(0, 253)
    const pw = String(input.appPassword || '').trim().slice(0, 100)
    if (!h || !pw) throw new Error('Handle and app password are required')
    const { blueskyPublisher } = await import('@/lib/publishing/bluesky')
    const check = await blueskyPublisher.check({ handle: h, appPassword: pw })
    if (!check.ok) throw new Error('Could not connect. Check the handle and the app password.')
    handle = h
    secretEnc = encryptToken(JSON.stringify({ appPassword: pw }))
  } else {
    throw new Error('This channel connects through its own sign-in')
  }
  if (!(await hasPaidPass(workspaceId, network))) throw new Error('No paid pass')
  await claim(req.id)
  try {
    const paidUntil = await consumeChannelPassCredit(workspaceId, network)
    const pass = paidUntil ? { paidUntil } : {}
    await prisma.socialAccount.upsert({
      where: { workspaceId_network_handle: { workspaceId, network, handle } },
      create: { userId, workspaceId, network, handle, externalId, secretEnc, ...pass },
      update: { externalId, secretEnc, status: 'active', ...pass },
    })
  } catch (e) {
    await release(req.id)
    throw e
  }
  await markConnected(req, handle)
  return handle
}

// ---------- SSRF guard for the one field an anonymous visitor controls (Mastodon server) ----------

export function privateAddr(a: string): boolean {
  if (a.includes(':')) {
    const x = a.toLowerCase()
    return x === '::1' || x === '::' || x.startsWith('fc') || x.startsWith('fd') || x.startsWith('fe8') || x.startsWith('fe9') || x.startsWith('fea') || x.startsWith('feb') || x.startsWith('::ffff:')
  }
  const p = a.split('.').map(Number)
  if (p.length !== 4 || p.some((n) => !Number.isInteger(n))) return true
  const [o1, o2] = p
  return o1 === 0 || o1 === 10 || o1 === 127 || (o1 === 169 && o2 === 254) || (o1 === 172 && o2 >= 16 && o2 <= 31) || (o1 === 192 && o2 === 168) || (o1 === 100 && o2 >= 64 && o2 <= 127) || o1 >= 224
}

/** The host must resolve, and only to public addresses. */
export async function assertPublicHost(host: string): Promise<void> {
  const dns = await import('dns/promises')
  const res = await dns.lookup(host, { all: true }).catch(() => [])
  if (!res.length || res.some((r) => privateAddr(r.address))) throw new Error('Enter a valid Mastodon server, for example mastodon.social')
}
