import { createHash, randomBytes } from 'crypto'
import { prisma } from '@/lib/prisma'
import { PublishError } from './types'

/**
 * X (Twitter) native provider.
 *
 * OAuth 2.0 user context with PKCE (X requires it). Posting uses v2/tweets;
 * images go through the v1.1 media/upload endpoint (scope media.write).
 * Free tier: write-only, 500 posts/month per app, 1 app.
 *
 * Credentials: system_settings `social.x` { clientId, clientSecret },
 * env fallback X_CLIENT_ID / X_CLIENT_SECRET.
 */

export const X_SCOPES = 'tweet.read tweet.write users.read offline.access media.write'

const redirectUri = () => `${(process.env.NEXT_PUBLIC_APP_URL || 'https://marktos.online').replace(/\/$/, '')}/api/social/x/callback`

export async function xCreds(): Promise<{ clientId: string; clientSecret: string } | null> {
  const row = await prisma.systemSetting.findUnique({ where: { key: 'social.x' } })
  const v = (row?.value ?? {}) as { clientId?: string; clientSecret?: string }
  const clientId = String(v.clientId || process.env.X_CLIENT_ID || '')
  const clientSecret = String(v.clientSecret || process.env.X_CLIENT_SECRET || '')
  return clientId && clientSecret ? { clientId, clientSecret } : null
}

async function lfetch(url: string, init: RequestInit = {}, timeoutMs = 20000) {
  const ctl = new AbortController()
  const timer = setTimeout(() => ctl.abort(), timeoutMs)
  try {
    const res = await fetch(url, { ...init, signal: ctl.signal, redirect: 'error' })
    const body = (await res.json().catch(() => ({}))) as Record<string, unknown>
    return { res, body }
  } finally {
    clearTimeout(timer)
  }
}

const basicAuth = (c: { clientId: string; clientSecret: string }) =>
  `Basic ${Buffer.from(`${encodeURIComponent(c.clientId)}:${encodeURIComponent(c.clientSecret)}`).toString('base64')}`

export async function xAuthorizeUrl(userId: string, workspaceId: string): Promise<string> {
  const c = await xCreds()
  if (!c) throw new Error('X is not set up by the platform owner yet')
  const state = randomBytes(24).toString('hex')
  const verifier = randomBytes(48).toString('base64url')
  const challenge = createHash('sha256').update(verifier).digest('base64url')
  await prisma.oauthKv.create({ data: { kind: 'x-state', key: state, value: JSON.stringify({ u: userId, w: workspaceId, v: verifier }), expiresAt: new Date(Date.now() + 10 * 60_000) } })
  const q = new URLSearchParams({ response_type: 'code', client_id: c.clientId, redirect_uri: redirectUri(), state, scope: X_SCOPES, code_challenge: challenge, code_challenge_method: 'S256' })
  return `https://twitter.com/i/oauth2/authorize?${q}`
}

export async function xExchange(state: string, code: string) {
  const row = await prisma.oauthKv.findUnique({ where: { kind_key: { kind: 'x-state', key: state } } })
  await prisma.oauthKv.deleteMany({ where: { kind: 'x-state', key: state } })
  if (!row || (row.expiresAt && row.expiresAt < new Date())) throw new Error('Connection expired, try again')
  const st = JSON.parse(row.value) as { u: string; w: string; v: string }
  const c = await xCreds()
  if (!c) throw new Error('X is not set up by the platform owner yet')
  const form = new URLSearchParams({ grant_type: 'authorization_code', code, redirect_uri: redirectUri(), code_verifier: st.v })
  const { res, body } = await lfetch('https://api.twitter.com/2/oauth2/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', authorization: basicAuth(c) }, body: form })
  if (!res.ok || !body.access_token) throw new Error('X did not return a token')
  const token = String(body.access_token)
  const me = await lfetch('https://api.twitter.com/2/users/me', { headers: { authorization: `Bearer ${token}` } })
  const data = (me.body.data ?? {}) as { id?: string; username?: string; name?: string }
  if (!me.res.ok || !data.id) throw new Error('Could not verify the X account')
  return {
    ...st,
    token,
    refreshToken: String(body.refresh_token || ''),
    expiresAt: Date.now() + Number(body.expires_in || 7200) * 1000,
    xUserId: String(data.id),
    username: String(data.username || data.name || 'x user'),
  }
}

type Secret = { x?: boolean; token?: string; refreshToken?: string; expiresAt?: number; xUserId?: string }

export async function xRefreshIfNeeded(secret: Secret): Promise<{ secret: Secret; changed: boolean }> {
  if (!secret.refreshToken || (secret.expiresAt && secret.expiresAt > Date.now() + 5 * 60_000)) return { secret, changed: false }
  const c = await xCreds()
  if (!c) throw new PublishError('X is not set up by the platform owner yet')
  const form = new URLSearchParams({ grant_type: 'refresh_token', refresh_token: secret.refreshToken })
  const { res, body } = await lfetch('https://api.twitter.com/2/oauth2/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', authorization: basicAuth(c) }, body: form })
  if (!res.ok || !body.access_token) throw Object.assign(new PublishError('Reconnect your account'), { reconnect: true })
  return {
    secret: { ...secret, token: String(body.access_token), refreshToken: String(body.refresh_token || secret.refreshToken), expiresAt: Date.now() + Number(body.expires_in || 7200) * 1000 },
    changed: true,
  }
}

function classify(res: Response, body: Record<string, unknown>, what: string): never {
  const blob = JSON.stringify(body).toLowerCase()
  if (blob.includes('cap') || blob.includes('usage-capped')) throw new PublishError('X API credits ran out - top up in the X Developer Console')
  if (res.status === 401 || res.status === 403) throw Object.assign(new PublishError('Reconnect your account'), { reconnect: true })
  if (res.status === 429 || res.status >= 500) throw new PublishError(`X is busy, will retry (${what})`, true)
  throw new PublishError(`X refused the ${what} (${res.status})`)
}

export async function publishToX(secret: Secret, text: string, images: { bytes: Buffer; mime: string; name: string }[]): Promise<{ id: string }> {
  const headers = { authorization: `Bearer ${secret.token}` }

  const mediaIds: string[] = []
  for (const img of images) {
    const form = new FormData()
    form.append('media', new Blob([new Uint8Array(img.bytes)], { type: img.mime }), img.name)
    form.append('media_category', 'tweet_image')
    const { res, body } = await lfetch('https://upload.twitter.com/1.1/media/upload.json', { method: 'POST', headers, body: form }, 90000)
    if (!res.ok || !body.media_id_string) classify(res, body, 'image upload')
    mediaIds.push(String(body.media_id_string))
  }

  const payload: Record<string, unknown> = { text }
  if (mediaIds.length) payload.media = { media_ids: mediaIds }
  const { res, body } = await lfetch('https://api.twitter.com/2/tweets', { method: 'POST', headers: { ...headers, 'content-type': 'application/json' }, body: JSON.stringify(payload) }, 30000)
  if (!res.ok) classify(res, body, 'post')
  const data = (body.data ?? {}) as { id?: string }
  return { id: String(data.id || '') }
}
