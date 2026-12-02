import { randomBytes } from 'crypto'
import { prisma } from '@/lib/prisma'
import { PublishError } from './types'

export const MASTODON_SCOPES = 'read:accounts write:statuses write:media'

/** Normalize and validate a user-typed instance host. https only, public DNS names only (no SSRF). */
export function cleanInstance(input: string): string {
  let h = String(input || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^@?[^@/]*@/, '').split('/')[0].split('?')[0]
  h = h.replace(/\.$/, '')
  if (!/^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$/.test(h) || h.length > 253) throw new Error('Enter a valid Mastodon server, for example mastodon.social')
  if (/^\d+(\.\d+){3}$/.test(h) || /(^|\.)(localhost|local|internal|lan)$/.test(h)) throw new Error('Enter a valid Mastodon server, for example mastodon.social')
  return h
}

const redirectUri = () => `${(process.env.NEXT_PUBLIC_APP_URL || 'https://marktos.online').replace(/\/$/, '')}/api/social/mastodon/callback`

async function mfetch(url: string, init: RequestInit = {}, timeoutMs = 20000) {
  const ctl = new AbortController()
  const timer = setTimeout(() => ctl.abort(), timeoutMs)
  try {
    const res = await fetch(url, { ...init, signal: ctl.signal, redirect: 'error' })
    const body = (await res.json().catch(() => ({}))) as Record<string, unknown>
    return { res, body }
  } catch (e) {
    throw new PublishError(e instanceof Error && e.name === 'AbortError' ? 'Request timed out' : 'Could not reach the Mastodon server', true)
  } finally {
    clearTimeout(timer)
  }
}

async function appFor(instance: string): Promise<{ id: string; secret: string }> {
  const key = `${instance}|${redirectUri()}`
  const row = await prisma.oauthKv.findUnique({ where: { kind_key: { kind: 'mastodon-app', key } } })
  if (row) return JSON.parse(row.value)
  const form = new URLSearchParams({ client_name: 'MarketOS', redirect_uris: redirectUri(), scopes: MASTODON_SCOPES, website: 'https://marktos.online' })
  const { res, body } = await mfetch(`https://${instance}/api/v1/apps`, { method: 'POST', body: form })
  if (!res.ok || !body.client_id || !body.client_secret) throw new Error('This server did not accept the connection. Check the server name.')
  const val = { id: String(body.client_id), secret: String(body.client_secret) }
  await prisma.oauthKv.upsert({ where: { kind_key: { kind: 'mastodon-app', key } }, create: { kind: 'mastodon-app', key, value: JSON.stringify(val) }, update: { value: JSON.stringify(val) } })
  return val
}

export async function mastodonAuthorizeUrl(instance: string, userId: string, workspaceId: string, extra: Record<string, string> = {}): Promise<string> {
  const app = await appFor(instance)
  const state = randomBytes(24).toString('hex')
  await prisma.oauthKv.create({ data: { kind: 'mastodon-state', key: state, value: JSON.stringify({ ...extra, u: userId, w: workspaceId, i: instance }), expiresAt: new Date(Date.now() + 10 * 60_000) } })
  const q = new URLSearchParams({ client_id: app.id, scope: MASTODON_SCOPES, redirect_uri: redirectUri(), response_type: 'code', state })
  return `https://${instance}/oauth/authorize?${q}`
}

export async function mastodonExchange(state: string, code: string) {
  const row = await prisma.oauthKv.findUnique({ where: { kind_key: { kind: 'mastodon-state', key: state } } })
  await prisma.oauthKv.deleteMany({ where: { kind: 'mastodon-state', key: state } })
  if (!row || (row.expiresAt && row.expiresAt < new Date())) throw new Error('Connection expired, try again')
  const st = JSON.parse(row.value) as { u: string; w: string; i: string; r?: string; k?: string }
  const app = await appFor(st.i)
  const form = new URLSearchParams({ grant_type: 'authorization_code', code, client_id: app.id, client_secret: app.secret, redirect_uri: redirectUri(), scope: MASTODON_SCOPES })
  const { res, body } = await mfetch(`https://${st.i}/oauth/token`, { method: 'POST', body: form })
  if (!res.ok || !body.access_token) throw new Error('Mastodon did not return a token')
  const token = String(body.access_token)
  const me = await mfetch(`https://${st.i}/api/v1/accounts/verify_credentials`, { headers: { authorization: `Bearer ${token}` } })
  if (!me.res.ok) throw new Error('Could not verify the Mastodon account')
  return { ...st, token, username: String(me.body.acct || me.body.username || ''), accountId: String(me.body.id || '') }
}

export async function publishToMastodon(instance: string, token: string, jobId: string, text: string, images: { bytes: Buffer; mime: string; name: string }[]) {
  const auth = { authorization: `Bearer ${token}` }
  const mediaIds: string[] = []
  for (const img of images) {
    const fd = new FormData()
    fd.append('file', new Blob([new Uint8Array(img.bytes)], { type: img.mime }), img.name)
    const { res, body } = await mfetch(`https://${instance}/api/v2/media`, { method: 'POST', headers: auth, body: fd }, 60000)
    if (res.status === 401 || res.status === 403) throw Object.assign(new PublishError('Reconnect your account'), { reconnect: true })
    if (res.status === 429 || res.status >= 500) throw new PublishError('Mastodon is busy, will retry', true)
    if (!res.ok || !body.id) throw new PublishError(`Mastodon refused the image (${res.status})`)
    mediaIds.push(String(body.id))
  }
  // Idempotency-Key makes a retry after a timeout safe: no double post.
  const payload: Record<string, unknown> = { status: text, visibility: 'public' }
  if (mediaIds.length) payload.media_ids = mediaIds
  const { res, body } = await mfetch(`https://${instance}/api/v1/statuses`, {
    method: 'POST',
    headers: { ...auth, 'content-type': 'application/json', 'idempotency-key': `marketos-${jobId}` },
    body: JSON.stringify(payload),
  })
  if (res.status === 401 || res.status === 403) throw Object.assign(new PublishError('Reconnect your account'), { reconnect: true })
  if (res.status === 429 || res.status >= 500) throw new PublishError('Mastodon is busy, will retry', true)
  if (!res.ok) throw new PublishError(`Mastodon refused the post: ${String(body.error || res.status).slice(0, 200)}`)
  return { id: String(body.id), url: String(body.url || body.uri || '') }
}
