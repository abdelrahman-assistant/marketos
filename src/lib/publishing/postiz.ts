import fs from 'fs/promises'
import path from 'path'
import { UPLOAD_DIR } from '../upload'
import { prisma } from '@/lib/prisma'
import { PublishError, fetchJson, type ConnectionCheck, type PostInput, type Publisher, type ProviderConfig, type PublishResult } from './types'

/**
 * POSTIZ ADAPTER
 *
 * Contract: https://docs.postiz.com/public-api/posts/create and
 * https://docs.postiz.com/public-api/introduction
 *
 * Auth:      `Authorization: <apiKey>` (no Bearer prefix)
 * Base URL:  cloud `https://api.postiz.com/public/v1`, self-host `https://<host>/api/public/v1`
 *            (the `apiUrl` setting holds the part before `/public/v1`)
 * check():   GET  {base}/integrations            -> the channels connected in Postiz
 * upload():  POST {base}/upload (multipart file) -> { id, path } used in the post body
 * publish(): POST {base}/posts
 *   { "type": "schedule" | "now", "date": "<ISO8601>", "shortLink": false, "tags": [],
 *     "posts": [{ "integration": { "id": "<integrationId>" },
 *                 "value": [{ "content": "<text>", "image": [{ id, path }] }],
 *                 "settings": { "__type": "<channel type, e.g. bluesky>" } }] }
 * Postiz schedules natively, so the job is sent once with `date` = scheduledFor.
 *
 * Postiz media must be uploaded to Postiz first: its post body references Postiz
 * media ids, never our own URLs. Local `/uploads/...` files are read from the
 * uploads volume and posted as multipart; absolute http(s) URLs go through
 * /upload-from-url so Postiz fetches them (the uploads route is not public, so a
 * bare `/uploads/...` path can never be handed to a provider).
 */

const MAX_MEDIA = 4

/** The apiUrl is user supplied (self-hosted Postiz), so keep it on the public internet. */
export function postizBaseUrl(cfg: ProviderConfig): string {
  const raw = (cfg.apiUrl || '').trim().replace(/\/+$/, '')
  if (!raw) throw new PublishError('Postiz API URL is required (for example https://api.postiz.com)')
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    throw new PublishError('Postiz API URL is not a valid URL')
  }
  if (url.protocol !== 'https:') throw new PublishError('Postiz API URL must use https')
  const host = url.hostname.toLowerCase()
  const blocked =
    host === 'localhost' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    /^127\./.test(host) ||
    /^10\./.test(host) ||
    /^192\.168\./.test(host) ||
    /^169\.254\./.test(host) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(host)
  if (blocked) throw new PublishError('Postiz API URL must be a public host')
  const base = url.pathname.replace(/\/+$/, '')
  return `${url.origin}${base}/public/v1`
}

function authHeaders(cfg: ProviderConfig) {
  const key = (cfg.apiKey || '').trim()
  if (!key) throw new PublishError('Postiz API key is required')
  return { authorization: key }
}

type Integration = { id?: string; name?: string; identifier?: string; disabled?: boolean; profile?: string }

export async function listIntegrations(cfg: ProviderConfig): Promise<Integration[]> {
  const { res, body } = await fetchJson(`${postizBaseUrl(cfg)}/integrations`, { headers: authHeaders(cfg) })
  if (res.status === 401 || res.status === 403) throw new PublishError('Postiz rejected the API key')
  if (res.status === 429 || res.status >= 500) throw new PublishError('Postiz is busy, will retry', true)
  if (!res.ok) throw new PublishError(`Postiz refused the request (${res.status})`)
  const list = Array.isArray(body) ? body : Array.isArray((body as { integrations?: unknown }).integrations) ? (body as { integrations: Integration[] }).integrations : []
  return list as Integration[]
}

/** Channel type (`settings.__type`) for the configured integration. */
async function channelType(cfg: ProviderConfig): Promise<string> {
  const explicit = (cfg.channelType || '').trim()
  if (explicit) return explicit
  const id = (cfg.integrationId || '').trim()
  if (!id) throw new PublishError('Postiz channel (integration) id is required')
  const match = (await listIntegrations(cfg)).find((i) => i.id === id)
  if (!match) throw new PublishError('That Postiz channel is not connected in Postiz')
  const type = (match.identifier || '').trim()
  if (!type) throw new PublishError('Postiz did not report a channel type for that channel')
  return type
}

type UploadedMedia = { id: string; path: string }

async function uploadOne(cfg: ProviderConfig, mediaUrl: string): Promise<UploadedMedia> {
  const base = postizBaseUrl(cfg)
  const name = path.basename(mediaUrl.split('?')[0])
  if (/^https?:\/\//i.test(mediaUrl)) {
    const { res, body } = await fetchJson(`${base}/upload-from-url`, {
      method: 'POST',
      headers: { ...authHeaders(cfg), 'content-type': 'application/json' },
      body: JSON.stringify({ url: mediaUrl }),
    })
    if (!res.ok) throw new PublishError(`Postiz could not fetch that media (${res.status})`, res.status === 429 || res.status >= 500)
    const m = body as { id?: string; path?: string }
    if (!m.id || !m.path) throw new PublishError('Postiz did not return media id and path')
    return { id: m.id, path: m.path }
  }
  // Our own upload: read the bytes from the uploads volume and hand them to Postiz.
  let bytes: Buffer
  try {
    bytes = await fs.readFile(path.join(UPLOAD_DIR, name))
  } catch {
    throw new PublishError('Attached media file was not found')
  }
  const form = new FormData()
  form.append('file', new Blob([new Uint8Array(bytes)], { type: mimeFor(name) }), name)
  const ctl = new AbortController()
  const timer = setTimeout(() => ctl.abort(), 30000)
  let res: Response
  try {
    res = await fetch(`${base}/upload`, { method: 'POST', headers: authHeaders(cfg), body: form, signal: ctl.signal })
  } catch (e) {
    throw new PublishError(e instanceof Error && e.name === 'AbortError' ? 'Postiz upload timed out' : 'Postiz upload failed', true)
  } finally {
    clearTimeout(timer)
  }
  const body = (await res.json().catch(() => ({}))) as { id?: string; path?: string }
  if (res.status === 429 || res.status >= 500) throw new PublishError('Postiz is busy, will retry', true)
  if (!res.ok) throw new PublishError(`Postiz refused the media (${res.status})`)
  if (!body.id || !body.path) throw new PublishError('Postiz did not return media id and path')
  return { id: body.id, path: body.path }
}

function mimeFor(name: string): string {
  const ext = path.extname(name).toLowerCase()
  const map: Record<string, string> = {
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.webp': 'image/webp',
    '.gif': 'image/gif',
    '.mp4': 'video/mp4',
  }
  return map[ext] || 'application/octet-stream'
}

/**
 * Platform-level Postiz credentials (owner only): system_settings key `social.postiz`
 * { apiUrl, apiKey }. Used for the LinkedIn Page channel. Null until the owner
 * has installed an API key, so the channel stays "coming soon" until then.
 */
export async function postizCreds(): Promise<ProviderConfig | null> {
  const row = await prisma.systemSetting.findUnique({ where: { key: 'social.postiz' } })
  const v = (row?.value ?? {}) as { apiUrl?: string; apiKey?: string }
  const apiKey = String(v.apiKey || process.env.POSTIZ_API_KEY || '').trim()
  if (!apiKey) return null
  return { apiUrl: String(v.apiUrl || process.env.POSTIZ_API_URL || 'https://api.postiz.com').trim(), apiKey }
}

/**
 * One-hour link where the customer signs in to the platform and approves.
 * Postiz sends the browser to `redirectUrl` afterwards. The result must still be
 * confirmed with listIntegrations: the redirect query can be forged.
 * https://docs.postiz.com/public-api/integrations/connect-link
 */
export async function postizConnectLink(cfg: ProviderConfig, integration: string, redirectUrl: string): Promise<string> {
  const { res, body } = await fetchJson(`${postizBaseUrl(cfg)}/integrations/connect`, {
    method: 'POST',
    headers: { ...authHeaders(cfg), 'content-type': 'application/json' },
    body: JSON.stringify({ integration, redirectUrl }),
    timeoutMs: 20000,
  })
  if (res.status === 401 || res.status === 403) throw new PublishError('Postiz rejected the API key')
  if (res.status === 402) throw new PublishError('Postiz plan has no channel slots left')
  if (res.status === 429 || res.status >= 500) throw new PublishError('Postiz is busy, try again shortly', true)
  const url = String((body as { url?: unknown }).url || '')
  if (!res.ok || !/^https:\/\//i.test(url)) throw new PublishError(`Postiz refused the connect request (${res.status})`)
  return url
}

/** Frees the Postiz channel slot. Postiz also removes that channel's scheduled posts. */
export async function postizDeleteChannel(cfg: ProviderConfig, id: string): Promise<void> {
  const { res } = await fetchJson(`${postizBaseUrl(cfg)}/integrations/${encodeURIComponent(id)}`, { method: 'DELETE', headers: authHeaders(cfg), timeoutMs: 20000 })
  if (res.status === 404) return
  if (res.status === 401 || res.status === 403) throw new PublishError('Postiz rejected the API key')
  if (!res.ok) throw new PublishError(`Postiz could not remove the channel (${res.status})`, res.status === 429 || res.status >= 500)
}

/** Count channels connected in Postiz for these credentials (admin overview). */
export async function postizChannelCount(cfg: ProviderConfig): Promise<number> {
  const list = await listIntegrations(cfg)
  return list.length
}

export const postizPublisher: Publisher = {
  spec: {
    id: 'postiz',
    name: 'Postiz',
    description: 'Multi-network scheduler (self-hosted or Postiz Cloud). Postiz schedules on its side and publishes to the channels connected there.',
    descriptionAr: 'جدولة لعدة شبكات (استضافة ذاتية أو Postiz Cloud). Postiz يتولى الجدولة والنشر على القنوات الموصولة عنده.',
    implemented: true,
    nativeScheduling: true,
    docsUrl: 'https://docs.postiz.com/public-api/introduction',
    fields: [
      { key: 'apiUrl', label: 'API URL', labelAr: 'رابط الـ API', secret: false, required: true, placeholder: 'https://api.postiz.com', help: 'Cloud: https://api.postiz.com. Self-host: https://your-postiz-host/api', helpAr: 'السحابة: https://api.postiz.com. استضافة ذاتية: https://your-postiz-host/api' },
      { key: 'apiKey', label: 'API key', labelAr: 'مفتاح الـ API', secret: true, required: true, help: 'Postiz: Settings, Public API.', helpAr: 'Postiz: الإعدادات، Public API.' },
      { key: 'integrationId', label: 'Channel (integration) ID', labelAr: 'معرّف القناة', secret: false, required: true, help: 'The channel to post to, from GET /public/v1/integrations.', helpAr: 'القناة المراد النشر عليها، من GET /public/v1/integrations.' },
      { key: 'channelType', label: 'Channel type (optional)', labelAr: 'نوع القناة (اختياري)', secret: false, required: false, placeholder: 'bluesky', help: 'Left empty, it is read from Postiz for the chosen channel.', helpAr: 'لو سِبته فاضي، هيُقرأ من Postiz للقناة المختارة.' },
    ],
  },
  async check(cfg): Promise<ConnectionCheck> {
    try {
      const list = await listIntegrations(cfg)
      const id = (cfg.integrationId || '').trim()
      if (!id) return { ok: false, error: 'Add the channel id from Postiz first' }
      const match = list.find((i) => i.id === id)
      if (!match) return { ok: false, error: 'That channel is not connected in Postiz' }
      if (match.disabled) return { ok: false, error: 'That channel is disabled in Postiz' }
      return { ok: true, account: match.name || match.identifier || id }
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : 'Check failed' }
    }
  },
  async publish(cfg, post: PostInput): Promise<PublishResult> {
    const text = post.text.trim()
    if (!text) throw new PublishError('Post text is empty')
    const integrationId = (cfg.integrationId || '').trim()
    if (!integrationId) throw new PublishError('Postiz channel (integration) id is required')
    if (post.mediaUrls.length > MAX_MEDIA) throw new PublishError(`Postiz accepts up to ${MAX_MEDIA} attachments per post`)
    const type = await channelType(cfg)

    const image: UploadedMedia[] = []
    for (const url of post.mediaUrls) image.push(await uploadOne(cfg, String(url)))

    const scheduled = post.scheduledFor instanceof Date && !Number.isNaN(post.scheduledFor.getTime())
    const body = {
      type: scheduled ? 'schedule' : 'now',
      ...(scheduled ? { date: (post.scheduledFor as Date).toISOString() } : {}),
      shortLink: false,
      tags: [],
      posts: [
        {
          integration: { id: integrationId },
          value: [{ content: text, image }],
          settings: { __type: type },
        },
      ],
    }
    const { res, body: reply } = await fetchJson(`${postizBaseUrl(cfg)}/posts`, {
      method: 'POST',
      headers: { ...authHeaders(cfg), 'content-type': 'application/json' },
      body: JSON.stringify(body),
      timeoutMs: 30000,
    })
    if (res.status === 401 || res.status === 403) throw new PublishError('Postiz rejected the API key')
    if (res.status === 429 || res.status >= 500) throw new PublishError('Postiz is busy, will retry', true)
    if (!res.ok) throw new PublishError(`Postiz refused the post (${res.status})`)
    const r = reply as { id?: string; posts?: { id?: string }[]; postId?: string }
    const id = String(r.id || r.postId || r.posts?.[0]?.id || '')
    if (!id) throw new PublishError('Postiz accepted the post but returned no id')
    return { externalId: id }
  },
}

/**
 * Postiz allows about 90 API requests per hour. The worker takes one slot here before every
 * Postiz publish. Sliding one-hour window kept in Redis, with headroom (default 80) for
 * connect and status calls. When the window is full the job waits (it does not burn an attempt
 * and it is not lost).
 */
export async function postizTakeSlot(
  limit = Number(process.env.POSTIZ_HOURLY_LIMIT) || 80,
): Promise<{ ok: true } | { ok: false; retryAfterMs: number }> {
  try {
    const { redis } = await import('@/lib/redis')
    const key = 'marketos:postiz:window'
    const now = Date.now()
    const HOUR = 3_600_000
    await redis.zremrangebyscore(key, 0, now - HOUR)
    const count = await redis.zcard(key)
    if (count >= limit) {
      const oldest = await redis.zrange(key, 0, 0, 'WITHSCORES')
      const oldestTs = Number(oldest[1]) || now
      return { ok: false, retryAfterMs: Math.max(30_000, oldestTs + HOUR - now + 1000) }
    }
    await redis.zadd(key, now, `${now}:${Math.random().toString(36).slice(2)}`)
    await redis.expire(key, 3700)
    return { ok: true }
  } catch {
    return { ok: true } // never block publishing because the limiter is unavailable
  }
}
