import { randomBytes } from 'crypto'
import { prisma } from '@/lib/prisma'
import { PublishError } from './types'

export type ChatNet = 'discord' | 'slack'
const APP = () => (process.env.NEXT_PUBLIC_APP_URL || 'https://marktos.online').replace(/\/$/, '')
const redirectUri = (n: ChatNet) => `${APP()}/api/social/${n}/callback`

/** App credentials are platform-owner settings (system_settings), env as fallback. Never shown to workspaces. */
export async function chatCreds(n: ChatNet): Promise<{ clientId: string; clientSecret: string } | null> {
  const row = await prisma.systemSetting.findUnique({ where: { key: `social.${n}` } })
  const v = (row?.value ?? {}) as { clientId?: string; clientSecret?: string }
  const up = n.toUpperCase()
  const clientId = String(v.clientId || process.env[`${up}_CLIENT_ID`] || '')
  const clientSecret = String(v.clientSecret || process.env[`${up}_CLIENT_SECRET`] || '')
  return clientId && clientSecret ? { clientId, clientSecret } : null
}

export async function chatAuthorizeUrl(n: ChatNet, userId: string, workspaceId: string, extra: Record<string, string> = {}): Promise<string> {
  const c = await chatCreds(n)
  if (!c) throw new Error(`${n} is not set up by the platform owner yet`)
  const state = randomBytes(24).toString('hex')
  await prisma.oauthKv.create({ data: { kind: `${n}-state`, key: state, value: JSON.stringify({ ...extra, u: userId, w: workspaceId }), expiresAt: new Date(Date.now() + 10 * 60_000) } })
  if (n === 'discord') {
    const q = new URLSearchParams({ client_id: c.clientId, response_type: 'code', scope: 'webhook.incoming', redirect_uri: redirectUri(n), state })
    return `https://discord.com/oauth2/authorize?${q}`
  }
  const q = new URLSearchParams({ client_id: c.clientId, scope: 'incoming-webhook', redirect_uri: redirectUri(n), state })
  return `https://slack.com/oauth/v2/authorize?${q}`
}

async function jfetch(url: string, init: RequestInit, timeoutMs = 20000) {
  const ctl = new AbortController()
  const timer = setTimeout(() => ctl.abort(), timeoutMs)
  try {
    const res = await fetch(url, { ...init, signal: ctl.signal, redirect: 'error' })
    const text = await res.text()
    let body: Record<string, unknown> = {}
    try { body = JSON.parse(text) } catch { body = { raw: text } }
    return { res, body }
  } catch (e) {
    throw new PublishError(e instanceof Error && e.name === 'AbortError' ? 'Request timed out' : 'Could not reach the service', true)
  } finally { clearTimeout(timer) }
}

export async function chatExchange(n: ChatNet, state: string, code: string) {
  const row = await prisma.oauthKv.findUnique({ where: { kind_key: { kind: `${n}-state`, key: state } } })
  await prisma.oauthKv.deleteMany({ where: { kind: `${n}-state`, key: state } })
  if (!row || (row.expiresAt && row.expiresAt < new Date())) throw new Error('Connection expired, try again')
  const st = JSON.parse(row.value) as { u: string; w: string; r?: string; k?: string }
  const c = await chatCreds(n)
  if (!c) throw new Error('Not configured')
  const form = new URLSearchParams({ client_id: c.clientId, client_secret: c.clientSecret, grant_type: 'authorization_code', code, redirect_uri: redirectUri(n) })
  if (n === 'discord') {
    const { res, body } = await jfetch('https://discord.com/api/oauth2/token', { method: 'POST', body: form, headers: { 'content-type': 'application/x-www-form-urlencoded' } })
    const wh = body.webhook as { id?: string; token?: string; channel_id?: string; guild_id?: string; name?: string } | undefined
    if (!res.ok || !wh?.id || !wh?.token) throw new Error('Discord did not return a channel')
    return { ...st, url: `https://discord.com/api/webhooks/${wh.id}/${wh.token}`, externalId: String(wh.id), handle: `discord-${wh.channel_id || wh.id}`.toLowerCase() }
  }
  const { res, body } = await jfetch('https://slack.com/api/oauth.v2.access', { method: 'POST', body: form, headers: { 'content-type': 'application/x-www-form-urlencoded' } })
  const iw = body.incoming_webhook as { url?: string; channel?: string; channel_id?: string } | undefined
  const team = body.team as { name?: string; id?: string } | undefined
  if (!res.ok || !body.ok || !iw?.url) throw new Error('Slack did not return a channel')
  if (!/^https:\/\/hooks\.slack\.com\//.test(iw.url)) throw new Error('Unexpected Slack webhook')
  const chan = String(iw.channel || iw.channel_id || 'channel').replace(/^#/, '')
  return { ...st, url: iw.url, externalId: String(iw.channel_id || ''), handle: `${String(team?.name || 'slack').toLowerCase().replace(/\s+/g, '-')}/${chan}`.toLowerCase() }
}

function sendErr(res: Response, what: string): never {
  if (res.status === 404 || res.status === 401 || res.status === 403 || res.status === 410) throw Object.assign(new PublishError('Reconnect your account'), { reconnect: true })
  if (res.status === 429 || res.status >= 500) throw new PublishError(`${what} is busy, will retry`, true)
  throw new PublishError(`${what} refused the post (${res.status})`)
}

export async function publishToDiscord(url: string, text: string, images: { bytes: Buffer; mime: string; name: string }[]) {
  if (!/^https:\/\/discord\.com\/api\/webhooks\/\d+\/[\w-]+$/.test(url)) throw new PublishError('Reconnect your account')
  let init: RequestInit
  if (images.length) {
    const fd = new FormData()
    fd.append('payload_json', JSON.stringify({ content: text.slice(0, 2000) }))
    images.slice(0, 10).forEach((img, i) => fd.append(`files[${i}]`, new Blob([new Uint8Array(img.bytes)], { type: img.mime }), img.name))
    init = { method: 'POST', body: fd }
  } else init = { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ content: text.slice(0, 2000) }) }
  const { res, body } = await jfetch(`${url}?wait=true`, init, 60000)
  if (!res.ok) sendErr(res, 'Discord')
  return { id: String(body.id || ''), url: '' }
}

export async function publishToSlack(url: string, text: string) {
  if (!/^https:\/\/hooks\.slack\.com\//.test(url)) throw new PublishError('Reconnect your account')
  const { res } = await jfetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text }) })
  if (!res.ok) sendErr(res, 'Slack')
  return { id: '', url: '' }
}
