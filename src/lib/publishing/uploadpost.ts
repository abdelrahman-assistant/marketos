import crypto from 'node:crypto'
import fs from 'fs/promises'
import path from 'path'
import { UPLOAD_DIR } from '../upload'
import { prisma } from '@/lib/prisma'
import { PublishError, fetchJson, type ConnectionCheck, type PostInput, type Publisher, type ProviderConfig, type PublishResult } from './types'

/**
 * UPLOAD-POST ADAPTER
 *
 * Contract: https://docs.upload-post.com/api/reference (OpenAPI at /openapi.json)
 *
 * Auth:      `Authorization: Apikey <apiKey>` (note: no Bearer, capital A)
 * Base URL:  https://api.upload-post.com/api
 *
 * Multi-tenant model: one Upload-Post *profile* per MarketOS workspace
 * (`POST /uploadposts/users { username }`), and one connected social account per
 * platform inside that profile. The client connects their own accounts through a
 * single-use JWT page (`POST /uploadposts/users/generate-jwt` -> access_url, 48h),
 * so MarketOS never sees their platform passwords.
 *
 * Publish:   POST /upload        multipart, `video` = file or public URL
 *            POST /upload_photos multipart, `photos[]` = files or public URLs
 *            POST /upload_text   multipart, `title` = the post text
 *   Fields:  user, platform[], title, description, scheduled_date (ISO-8601, <=365d),
 *            async_upload. `scheduled_date` schedules on Upload-Post's side; the
 *            response then carries `job_id` (scheduled) or `request_id` (async).
 * Status:    GET /uploadposts/status?request_id=... | ?job_id=...
 * Webhooks:  POST /uploadposts/users/notifications (account level) with HMAC-SHA256
 *            in `X-Upload-Post-Signature`; secret from POST /uploadposts/users/webhook-secret.
 *
 * Platform limits that matter here: Facebook publishes to Pages only (page id is
 * chosen per post), Instagram needs a Business/Creator account, and each profile
 * holds at most one account per platform.
 */

const BASE = 'https://api.upload-post.com/api'
const MAX_MEDIA = 10

export type UploadPostPlatform =
  | 'instagram'
  | 'facebook'
  | 'tiktok'
  | 'linkedin'
  | 'x'
  | 'threads'
  | 'youtube'
  | 'pinterest'
  | 'bluesky'
  | 'telegram'
  | 'google_business'
  | 'mastodon'
  | 'wordpress'

function authHeaders(cfg: ProviderConfig): Record<string, string> {
  const key = (cfg.apiKey || '').trim()
  if (!key) throw new PublishError('Upload-Post API key is required')
  return { authorization: `Apikey ${key}` }
}

function profileName(cfg: ProviderConfig): string {
  const user = (cfg.user || '').trim()
  if (!user) throw new PublishError('Upload-Post profile (user) is required')
  return user
}

function platformName(cfg: ProviderConfig): string {
  const platform = (cfg.platform || '').trim().toLowerCase()
  if (!platform) throw new PublishError('Upload-Post platform is required')
  return platform
}

/** The provider's own explanation, so a failure says what to fix instead of just a status code. */
function providerMessage(body: unknown): string {
  if (!body || typeof body !== 'object') return ''
  const b = body as Record<string, unknown>
  const pick = (v: unknown): string => {
    if (typeof v === 'string') return v
    if (Array.isArray(v)) return v.map(pick).filter(Boolean).join('; ')
    if (v && typeof v === 'object') return Object.values(v as Record<string, unknown>).map(pick).filter(Boolean).join('; ')
    return ''
  }
  for (const key of ['error', 'message', 'detail', 'error_description', 'errors', 'reason']) {
    const text = pick(b[key]).trim()
    if (text) return text.slice(0, 300)
  }
  return ''
}

/** Map HTTP failures onto PublishError, so the worker knows what to retry. */
function throwFor(res: Response, what: string, body?: unknown) {
  const detail = providerMessage(body)
  const withDetail = detail ? `: ${detail}` : ''
  const code = String((body as { error_code?: unknown } | undefined)?.error_code || '')
  if (code === 'PROFILE_LIMIT_REACHED') {
    throw new PublishError(
      'Upload-Post allows 2 profiles on the current plan and both are used. Remove an unused profile in Upload-Post, or upgrade the plan, then connect again.',
    )
  }
  if (res.status === 401 || res.status === 403) throw new PublishError(`Upload-Post rejected the API key${withDetail}`)
  if (res.status === 402) throw new PublishError(`Upload-Post plan limit reached (profiles or quota)${withDetail}`)
  if (res.status === 404) throw new PublishError(`${what}: not found in Upload-Post${withDetail}`)
  if (res.status === 429 || res.status >= 500) throw new PublishError(`Upload-Post is busy, will retry${withDetail}`, true)
  if (!res.ok) throw new PublishError(`Upload-Post refused ${what} (${res.status})${withDetail}`)
}

/**
 * Platform-level credentials (owner only): system_settings key `social.uploadpost`
 * { apiKey }. One key covers every workspace profile, which is why it is stored
 * once instead of per connection. Null until the owner has installed a key.
 */
export async function uploadPostCreds(): Promise<{ apiKey: string } | null> {
  const row = await prisma.systemSetting.findUnique({ where: { key: 'social.uploadpost' } })
  const v = (row?.value ?? {}) as { apiKey?: string }
  const apiKey = String(v.apiKey || process.env.UPLOADPOST_API_KEY || '').trim()
  return apiKey ? { apiKey } : null
}

/** Effective config for a connection: per-connection values win, the platform key fills the rest. */
export async function withPlatformKey(cfg: ProviderConfig): Promise<ProviderConfig> {
  if ((cfg.apiKey || '').trim()) return cfg
  const creds = await uploadPostCreds()
  return creds ? { ...cfg, apiKey: creds.apiKey } : cfg
}

type SocialAccount = { username?: string; handle?: string; display_name?: string; reauth_required?: boolean }
type Profile = { username?: string; display_name?: string; social_accounts?: Record<string, SocialAccount> }

export type ProfileRow = { username?: string; display_name?: string; social_accounts?: Record<string, SocialAccount> }

/** Every profile under the API key. Used by the admin overview and the connect check. */
export async function listProfiles(cfg: ProviderConfig): Promise<ProfileRow[]> {
  const { res, body } = await fetchJson(`${BASE}/uploadposts/users`, { headers: authHeaders(cfg), timeoutMs: 20000 })
  throwFor(res, 'the profile list')
  const b = body as { profiles?: ProfileRow[]; users?: ProfileRow[] } | ProfileRow[]
  if (Array.isArray(b)) return b
  return (b.profiles || b.users || []) as ProfileRow[]
}

export async function getProfile(cfg: ProviderConfig): Promise<Profile> {
  const { res, body } = await fetchJson(`${BASE}/uploadposts/users/${encodeURIComponent(profileName(cfg))}`, {
    headers: authHeaders(cfg),
  })
  if (res.status === 404) throw new PublishError('That Upload-Post profile does not exist')
  throwFor(res, 'the profile request')
  return ((body as { profile?: Profile }).profile ?? {}) as Profile
}

/** Create the profile for a workspace if it is not there yet. Safe to call twice. */
export async function ensureProfile(cfg: ProviderConfig, displayName?: string): Promise<{ created: boolean }> {
  const user = profileName(cfg)
  try {
    await getProfile(cfg)
    return { created: false }
  } catch (e) {
    if (!(e instanceof PublishError) || !/does not exist/.test(e.message)) throw e
  }
  const { res } = await fetchJson(`${BASE}/uploadposts/users`, {
    method: 'POST',
    headers: { ...authHeaders(cfg), 'content-type': 'application/json' },
    body: JSON.stringify({ username: user, ...(displayName ? { display_name: displayName.slice(0, 100) } : {}) }),
  })
  // 409 = another request created it first, which is the same end state.
  if (res.status === 409) return { created: false }
  throwFor(res, 'the profile creation')
  return { created: true }
}

/**
 * Single-use link (48h) where the client signs in to each platform and approves.
 * Returns the branded page URL; the platforms listed there can be narrowed.
 * https://docs.upload-post.com/api/reference#generate-jwt
 */
export async function connectUrl(
  cfg: ProviderConfig,
  redirectUrl: string,
  opts: { platforms?: string[]; title?: string; description?: string; logoUrl?: string; redirectButtonText?: string } = {},
): Promise<string> {
  const user = profileName(cfg)
  await ensureProfile(cfg)
  const { res, body } = await fetchJson(`${BASE}/uploadposts/users/generate-jwt`, {
    method: 'POST',
    headers: { ...authHeaders(cfg), 'content-type': 'application/json' },
    body: JSON.stringify({
      username: user,
      redirect_url: redirectUrl,
      ...(opts.platforms?.length ? { platforms: opts.platforms } : {}),
      ...(opts.title ? { connect_title: opts.title } : {}),
      ...(opts.description ? { connect_description: opts.description } : {}),
      ...(opts.logoUrl ? { logo_image: opts.logoUrl } : {}),
      ...(opts.redirectButtonText ? { redirect_button_text: opts.redirectButtonText } : {}),
    }),
    timeoutMs: 20000,
  })
  throwFor(res, 'the connect request')
  const url = String((body as { access_url?: unknown }).access_url || '')
  if (!/^https:\/\//i.test(url)) throw new PublishError('Upload-Post returned no connect link')
  return url
}

/** Disconnect one platform from the profile (frees that channel). */
export async function disconnectPlatform(cfg: ProviderConfig, platform: string): Promise<void> {
  const { res } = await fetchJson(
    `${BASE}/uploadposts/users/social?user=${encodeURIComponent(profileName(cfg))}&platform=${encodeURIComponent(platform)}`,
    { method: 'DELETE', headers: authHeaders(cfg), timeoutMs: 20000 },
  )
  if (res.status === 404) return
  throwFor(res, 'the disconnect request')
}

export type FacebookPage = { id: string; name: string }

/** Facebook publishes to a Page, so a profile must pick one before Facebook posts work. */
export async function listFacebookPages(cfg: ProviderConfig): Promise<{ pages: FacebookPage[]; selectedPageId: string | null; selectedPageName: string | null }> {
  const { res, body } = await fetchJson(
    `${BASE}/uploadposts/users/facebook-page?profile_username=${encodeURIComponent(profileName(cfg))}`,
    { headers: authHeaders(cfg), timeoutMs: 20000 },
  )
  throwFor(res, 'the Facebook pages request')
  const b = body as { pages?: { id?: unknown; name?: unknown }[]; selected_page_id?: unknown; selected_page_name?: unknown }
  const pages = (b.pages || [])
    .map((p) => ({ id: String(p.id || ''), name: String(p.name || '') }))
    .filter((p) => p.id)
  return {
    pages,
    selectedPageId: b.selected_page_id ? String(b.selected_page_id) : null,
    selectedPageName: b.selected_page_name ? String(b.selected_page_name) : null,
  }
}

export async function setFacebookPage(cfg: ProviderConfig, pageId: string): Promise<void> {
  const { res } = await fetchJson(`${BASE}/uploadposts/users/facebook-page`, {
    method: 'POST',
    headers: { ...authHeaders(cfg), 'content-type': 'application/json' },
    body: JSON.stringify({ profile_username: profileName(cfg), facebook_page_id: String(pageId) }),
    timeoutMs: 20000,
  })
  throwFor(res, 'the Facebook page selection')
}

export type LinkedinPage = { id: string; name: string }

/** LinkedIn has no page chooser in OAuth. The profile posts as the member unless one Page is pinned. */
export async function listLinkedinPages(cfg: ProviderConfig): Promise<{ pages: LinkedinPage[]; selectedPageId: string | null; selectedPageName: string | null }> {
  const { res, body } = await fetchJson(
    `${BASE}/uploadposts/users/linkedin-page?profile_username=${encodeURIComponent(profileName(cfg))}`,
    { headers: authHeaders(cfg), timeoutMs: 25000 },
  )
  throwFor(res, 'the LinkedIn pages request', body)
  const b = (body && typeof body === 'object' ? body : {}) as { pages?: { id?: unknown; name?: unknown }[]; selected_page_id?: unknown; selected_page_name?: unknown }
  return {
    pages: (b.pages || []).map((p) => ({ id: String(p.id || ''), name: String(p.name || '') })).filter((p) => p.id),
    selectedPageId: b.selected_page_id ? String(b.selected_page_id) : null,
    selectedPageName: b.selected_page_name ? String(b.selected_page_name) : null,
  }
}

/** Pin a Page to the profile, or pass null to go back to posting as the member. */
export async function setLinkedinPage(cfg: ProviderConfig, pageId: string | null): Promise<void> {
  const payload = pageId ? { profile_username: profileName(cfg), linkedin_page_id: String(pageId) } : { profile_username: profileName(cfg) }
  const { res, body } = await fetchJson(`${BASE}/uploadposts/users/linkedin-page`, {
    method: pageId ? 'POST' : 'DELETE',
    headers: { ...authHeaders(cfg), 'content-type': 'application/json' },
    body: JSON.stringify(payload),
    timeoutMs: 25000,
  })
  throwFor(res, 'the LinkedIn page selection', body)
}

export async function deleteProfile(cfg: ProviderConfig): Promise<void> {
  const { res } = await fetchJson(`${BASE}/uploadposts/users/${encodeURIComponent(profileName(cfg))}`, {
    method: 'DELETE',
    headers: authHeaders(cfg),
    timeoutMs: 20000,
  })
  if (res.status === 404) return
  throwFor(res, 'the profile deletion')
}

export type UploadStatus = {
  success?: boolean
  status?: string
  results?: Record<string, { success?: boolean; url?: string; error?: string; post_id?: string; publish_id?: string }>
}

/** Poll a scheduled job (`jobId`) or an async upload (`requestId`). */
export async function uploadStatus(cfg: ProviderConfig, id: { jobId?: string; requestId?: string }): Promise<UploadStatus> {
  const q = id.jobId ? `job_id=${encodeURIComponent(id.jobId)}` : `request_id=${encodeURIComponent(id.requestId || '')}`
  if (!id.jobId && !id.requestId) throw new PublishError('A job id or request id is needed')
  const { res, body } = await fetchJson(`${BASE}/uploadposts/status?${q}`, { headers: authHeaders(cfg) })
  throwFor(res, 'the status request')
  return body as UploadStatus
}

const MIME: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.mp4': 'video/mp4',
  '.mov': 'video/quicktime',
  '.webm': 'video/webm',
}

const VIDEO_EXT = new Set(['.mp4', '.mov', '.webm', '.m4v'])

/** Attach one of our media files to a form. Local `/uploads/...` files are read
 *  from the uploads volume (that route is not public); http(s) URLs are passed
 *  through so Upload-Post fetches them itself. */
async function attachMedia(form: FormData, field: string, mediaUrl: string) {
  const clean = mediaUrl.split('?')[0]
  if (/^https?:\/\//i.test(clean)) {
    form.append(field, clean)
    return
  }
  const name = path.basename(clean)
  let bytes: Buffer
  try {
    bytes = await fs.readFile(path.join(UPLOAD_DIR, name))
  } catch {
    throw new PublishError('Attached media file was not found')
  }
  const mime = MIME[path.extname(name).toLowerCase()] || 'application/octet-stream'
  form.append(field, new Blob([new Uint8Array(bytes)], { type: mime }), name)
}

async function postForm(endpoint: string, cfg: ProviderConfig, form: FormData) {
  const ctl = new AbortController()
  const timer = setTimeout(() => ctl.abort(), 60000)
  let res: Response
  try {
    res = await fetch(`${BASE}${endpoint}`, {
      method: 'POST',
      headers: authHeaders(cfg),
      body: form,
      signal: ctl.signal,
    })
  } catch (e) {
    throw new PublishError(e instanceof Error && e.name === 'AbortError' ? 'Upload-Post upload timed out' : 'Upload-Post upload failed', true)
  } finally {
    clearTimeout(timer)
  }
  const body = (await res.json().catch(() => ({}))) as Record<string, unknown>
  if (!res.ok) {
    // Keep the provider's answer in the container log: the job row only stores the message.
    console.error('[uploadpost] upload refused', endpoint, res.status, JSON.stringify(body).slice(0, 600))
  }
  throwFor(res, 'the upload', body)
  return body
}

export const uploadPostPublisher: Publisher = {
  spec: {
    id: 'uploadpost',
    name: 'Upload-Post',
    description:
      'Unified posting API with 22 networks. One Upload-Post profile per workspace; the client connects their own accounts through a single-use link. Schedules on its side.',
    descriptionAr:
      'واجهة نشر موحّدة لـ22 منصة. بروفايل Upload-Post لكل مساحة عمل، والعميل بيربط حساباته بنفسه من لينك لمرة واحدة. الجدولة عندهم.',
    implemented: true,
    nativeScheduling: true,
    docsUrl: 'https://docs.upload-post.com/api/reference',
    fields: [
      {
        key: 'apiKey',
        label: 'API key',
        labelAr: 'مفتاح الـ API',
        secret: true,
        required: false,
        help: 'Set once for the whole platform in Admin, Publishing providers. Leave empty here to use that key.',
        helpAr: 'يتحدد مرة واحدة لكل المنصة من لوحة الأدمن. سيبها فاضية هنا لو المفتاح متسجل هناك.',
      },
      {
        key: 'user',
        label: 'Profile (user)',
        labelAr: 'البروفايل',
        secret: false,
        required: true,
        placeholder: 'ws_5f3c1a2b',
        help: 'The Upload-Post profile this workspace publishes as. Created on first connect.',
        helpAr: 'بروفايل Upload-Post اللي مساحة العمل بتنشر بيه. بيتعمل أول مرة تربط.',
      },
      {
        key: 'platform',
        label: 'Platform',
        labelAr: 'المنصة',
        secret: false,
        required: true,
        placeholder: 'instagram',
        help: 'instagram, facebook, tiktok, linkedin, x, threads, youtube, pinterest, bluesky, telegram.',
        helpAr: 'instagram, facebook, tiktok, linkedin, x, threads, youtube, pinterest, bluesky, telegram.',
      },
      {
        key: 'facebookPageId',
        label: 'Facebook Page id (Facebook only)',
        labelAr: 'معرّف صفحة فيسبوك (لو المنصة فيسبوك)',
        secret: false,
        required: false,
        help: 'Upload-Post posts to Pages, so the page id is required for Facebook.',
        helpAr: 'النشر على فيسبوك للصفحات بس، فمعرّف الصفحة مطلوب.',
      },
    ],
  },

  async check(rawCfg): Promise<ConnectionCheck> {
    try {
      const cfg = await withPlatformKey(rawCfg)
      const platform = platformName(cfg)
      const profile = await getProfile(cfg)
      const account = profile.social_accounts?.[platform]
      if (!account) return { ok: false, error: `That profile has no ${platform} account connected` }
      if (account.reauth_required) return { ok: false, error: `${platform} needs to be reconnected` }
      return { ok: true, account: account.handle || account.display_name || account.username || platform }
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : 'Check failed' }
    }
  },

  async publish(rawCfg, post: PostInput): Promise<PublishResult> {
    const cfg = await withPlatformKey(rawCfg)
    const text = post.text.trim()
    const platform = platformName(cfg)
    if (post.mediaUrls.length > MAX_MEDIA) throw new PublishError(`Upload-Post accepts up to ${MAX_MEDIA} attachments per post`)

    const videos = post.mediaUrls.filter((u) => VIDEO_EXT.has(path.extname(String(u).split('?')[0]).toLowerCase()))
    const images = post.mediaUrls.filter((u) => !videos.includes(u))
    if (videos.length > 1) throw new PublishError('One video per post is supported')
    if (!text && post.mediaUrls.length === 0) throw new PublishError('Post text is empty')

    // A time that has already passed means "post now"; sending it as a scheduled_date
    // would be refused by the provider as a past date.
    const scheduled =
      post.scheduledFor instanceof Date &&
      !Number.isNaN(post.scheduledFor.getTime()) &&
      post.scheduledFor.getTime() > Date.now() + 60_000
    const form = new FormData()
    form.append('user', profileName(cfg))
    form.append('platform[]', platform)
    if (text) form.append('title', text)
    if (platform === 'facebook') {
      // Facebook only publishes to a Page. Prefer a configured id, else the page the
      // profile has chosen, else the single page the connection can see.
      let pageId = (cfg.facebookPageId || '').trim()
      if (!pageId) {
        const pages = await listFacebookPages(cfg)
        pageId = (pages.selectedPageId || '').trim()
        if (!pageId && pages.pages.length === 1) pageId = pages.pages[0].id
        if (!pageId) {
          throw new PublishError(
            pages.pages.length
              ? 'Choose the Facebook Page in Connect > Facebook Page before posting'
              : 'No Facebook Page is available for this connection. Reconnect Facebook and pick a Page.',
          )
        }
      }
      form.append('facebook_page_id', pageId)
    }
    const fc = String(post.options?.firstComment || '').trim()
    if (fc && ['instagram', 'facebook', 'threads', 'bluesky', 'reddit', 'x', 'youtube', 'linkedin'].includes(platform)) form.append('first_comment', fc)
    if (post.options?.story) {
      if (post.mediaUrls.length === 0) throw new PublishError('A Story needs a photo or video')
      if (platform === 'instagram') form.append('media_type', 'STORIES')
      else if (platform === 'facebook') form.append('facebook_media_type', 'STORIES')
    }
    applySettings(form, platform, post.options?.settings, videos.length > 0)
    if (scheduled) {
      form.append('scheduled_date', (post.scheduledFor as Date).toISOString())
      form.append('async_upload', 'true')
    }

    let endpoint = '/upload_text'
    if (videos.length) {
      endpoint = '/upload'
      await attachMedia(form, 'video', String(videos[0]))
    } else if (images.length) {
      endpoint = '/upload_photos'
      for (const url of images) await attachMedia(form, 'photos[]', String(url))
    }

    const body = await postForm(endpoint, cfg, form)
    const r = body as {
      request_id?: string
      job_id?: string
      results?: Record<string, { success?: boolean; url?: string; error?: string; post_id?: string; publish_id?: string }>
    }
    const externalId = String(r.job_id || r.request_id || '')
    const perPlatform = r.results?.[platform]
    if (perPlatform && perPlatform.success === false) {
      throw new PublishError(perPlatform.error || `Upload-Post could not post to ${platform}`)
    }
    if (!externalId && !perPlatform) throw new PublishError('Upload-Post accepted the post but returned no id')
    return {
      externalId: externalId || String(perPlatform?.post_id || perPlatform?.publish_id || ''),
      externalUrl: perPlatform?.url,
    }
  },
}

export type NotificationSettings = {
  webhook_url?: string | null
  webhook_events?: string[] | null
  webhook_secret?: string | null
}

/** Current account-level notification settings (includes the signing secret). */
export async function notificationSettings(cfg: ProviderConfig): Promise<NotificationSettings> {
  const { res, body } = await fetchJson(`${BASE}/uploadposts/users/notifications`, { headers: authHeaders(cfg), timeoutMs: 20000 })
  throwFor(res, 'the notification settings')
  return ((body as { notifications?: NotificationSettings }).notifications ?? {}) as NotificationSettings
}

/**
 * Point result webhooks at MarketOS. The signing secret is created with the first
 * webhook URL and returned by the settings call, so callers can store it.
 */
export async function setResultWebhook(cfg: ProviderConfig, url: string, events: string[]): Promise<string> {
  const { res } = await fetchJson(`${BASE}/uploadposts/users/notifications`, {
    method: 'POST',
    headers: { ...authHeaders(cfg), 'content-type': 'application/json' },
    body: JSON.stringify({ webhook_url: url, webhook_events: events }),
    timeoutMs: 20000,
  })
  throwFor(res, 'the webhook registration')
  const current = await notificationSettings(cfg)
  if (!current.webhook_secret) {
    const rotated = await fetchJson(`${BASE}/uploadposts/users/webhook-secret`, {
      method: 'POST',
      headers: authHeaders(cfg),
      timeoutMs: 20000,
    })
    throwFor(rotated.res, 'the webhook secret')
    const secret = String((rotated.body as { webhook_secret?: unknown }).webhook_secret || '')
    if (!secret) throw new PublishError('Upload-Post returned no webhook secret')
    return secret
  }
  return String(current.webhook_secret)
}

/** Verify `X-Upload-Post-Signature` (HMAC-SHA256 over the raw body, hex). */
export function verifyWebhookSignature(rawBody: string, signature: string, secret: string): boolean {
  if (!signature || !secret) return false
  const expected = crypto.createHmac('sha256', secret).update(rawBody, 'utf8').digest('hex')
  const a = Buffer.from(expected, 'utf8')
  const b = Buffer.from(signature.replace(/^sha256=/, ''), 'utf8')
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}

// ---------------------------------------------------------------------------
// Analytics (read only)
// ---------------------------------------------------------------------------

export type AccountMetrics = {
  followers?: number
  reach?: number
  views?: number
  impressions?: number
  profileViews?: number
  likes?: number
  comments?: number
  shares?: number
  saves?: number
  video_count?: number
  following?: number
  reach_timeseries?: Array<{ date: string; value: number }>
  error?: string
}

function num(v: unknown): number | undefined {
  const n = typeof v === 'number' ? v : Number(v)
  return Number.isFinite(n) ? n : undefined
}

/** Account level numbers for one or more platforms of the profile. Platforms that fail come back with an `error`. */
export async function accountAnalytics(
  cfg: ProviderConfig,
  platforms: string[],
  opts: { facebookPageId?: string } = {},
): Promise<Record<string, AccountMetrics>> {
  const list = platforms.filter(Boolean)
  if (!list.length) return {}
  const q = new URLSearchParams({ platforms: list.join(',') })
  if (opts.facebookPageId) q.set('page_id', opts.facebookPageId)
  const { res, body } = await fetchJson(`${BASE}/analytics/${encodeURIComponent(profileName(cfg))}?${q}`, {
    headers: authHeaders(cfg),
    timeoutMs: 30000,
  })
  throwFor(res, 'the analytics request', body)
  const raw = (body && typeof body === 'object' ? body : {}) as Record<string, Record<string, unknown>>
  const out: Record<string, AccountMetrics> = {}
  for (const p of list) {
    const r = raw[p]
    if (!r || typeof r !== 'object') continue
    if (typeof r.error === 'string' || typeof r.message === 'string' && r.followers === undefined && r.views === undefined) {
      out[p] = { error: String(r.error || r.message).slice(0, 200) }
      continue
    }
    const series = Array.isArray(r.reach_timeseries)
      ? (r.reach_timeseries as Array<{ date?: unknown; value?: unknown }>)
          .map((x) => ({ date: String(x.date || ''), value: num(x.value) ?? 0 }))
          .filter((x) => x.date)
      : undefined
    out[p] = {
      followers: num(r.followers),
      reach: num(r.reach),
      views: num(r.views ?? r.impressions),
      impressions: num(r.impressions ?? r.views),
      profileViews: num(r.profileViews),
      likes: num(r.likes),
      comments: num(r.comments),
      shares: num(r.shares),
      saves: num(r.saves),
      video_count: num(r.video_count),
      following: num(r.following),
      reach_timeseries: series,
    }
  }
  return out
}

// ---------------------------------------------------------------------------
// Audience insights (demographics, followers online, daily follower series)
// Upload-Post answers this for TikTok only today; other platforms return 400 platform_not_supported.
// ---------------------------------------------------------------------------

export type AudienceInsights = {
  range: { start: string; end: string } | null
  countries: Array<{ label: string; pct: number }>
  cities: Array<{ label: string; pct: number }>
  ages: Array<{ label: string; pct: number }>
  genders: Array<{ label: string; pct: number }>
  hours: Array<{ hour: number; online: number }>
  daily: Array<{ date: string; total: number | null; gained: number | null; lost: number | null }>
}

export const AUDIENCE_PLATFORMS = ['tiktok'] as const

export async function audienceInsights(cfg: ProviderConfig, platform: string): Promise<AudienceInsights | 'unsupported' | null> {
  if (!(AUDIENCE_PLATFORMS as readonly string[]).includes(platform)) return 'unsupported'
  const q = new URLSearchParams({ platform, user: profileName(cfg) })
  const { res, body } = await fetchJson(`${BASE}/uploadposts/audience?${q}`, { headers: authHeaders(cfg), timeoutMs: 30000 })
  if (res.status === 400 && JSON.stringify(body ?? '').includes('platform_not_supported')) return 'unsupported'
  if (res.status === 404) return null
  throwFor(res, 'the audience request', body)
  const b = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>
  const aud = (b.audience && typeof b.audience === 'object' ? b.audience : {}) as Record<string, unknown>
  const dist = (key: string, field: string) =>
    (Array.isArray(aud[key]) ? (aud[key] as Array<Record<string, unknown>>) : [])
      .map((x) => ({ label: String(x[field] ?? ''), pct: Math.round((num(x.percentage) ?? 0) * 1000) / 10 }))
      .filter((x) => x.label && x.pct > 0)
      .sort((a, c) => c.pct - a.pct)
  const rng = b.range && typeof b.range === 'object' ? (b.range as Record<string, unknown>) : null
  return {
    range: rng && rng.start_date && rng.end_date ? { start: String(rng.start_date), end: String(rng.end_date) } : null,
    countries: dist('countries', 'country').slice(0, 8),
    cities: dist('cities', 'city').slice(0, 8),
    ages: dist('ages', 'age'),
    genders: dist('genders', 'gender'),
    hours: (Array.isArray(b.activity_by_hour) ? (b.activity_by_hour as Array<Record<string, unknown>>) : [])
      .map((x) => ({ hour: Number(x.hour), online: num(x.followers_online) ?? 0 }))
      .filter((x) => Number.isInteger(x.hour) && x.hour >= 0 && x.hour <= 23),
    daily: (Array.isArray(b.followers_daily) ? (b.followers_daily as Array<Record<string, unknown>>) : [])
      .map((x) => ({ date: String(x.date ?? ''), total: num(x.total) ?? null, gained: num(x.new) ?? null, lost: num(x.lost) ?? null }))
      .filter((x) => x.date),
  }
}

export type HistoryPost = { platform: string; platformPostId: string; title: string; at: string | null; url: string | null }

/**
 * Posts Upload-Post itself published for this profile (any app or the dashboard), newest first.
 * The history is account wide, so it is filtered to the profile here.
 */
export async function recentUploads(cfg: ProviderConfig, limit = 40): Promise<HistoryPost[]> {
  const me = profileName(cfg)
  const { res, body } = await fetchJson(`${BASE}/uploadposts/history?limit=${limit}`, { headers: authHeaders(cfg), timeoutMs: 25000 })
  throwFor(res, 'the upload history', body)
  const list = (body && typeof body === 'object' && Array.isArray((body as { history?: unknown }).history) ? (body as { history: Array<Record<string, unknown>> }).history : [])
  return list
    .filter((h) => h.profile_username === me && h.success === true && h.platform_post_id)
    .map((h) => ({
      platform: String(h.platform),
      platformPostId: String(h.platform_post_id),
      title: String(h.post_title || h.post_caption || '').replace(/\s+/g, ' ').trim().slice(0, 90),
      at: typeof h.upload_timestamp === 'string' ? h.upload_timestamp : null,
      url: typeof h.post_url === 'string' ? h.post_url : null,
    }))
}

export type MediaItem = { id: string; caption: string; at: string | null; url: string | null; thumb?: string | null; kind?: string | null }

/** One page of the account's own posts. `next` is the platform cursor (null on the last page or where the platform has none). */
export async function listMediaPage(cfg: ProviderConfig, platform: string, limit = 20, cursor?: string | null, captionMax = 90): Promise<{ items: MediaItem[]; next: string | null }> {
  const q = new URLSearchParams({ platform, user: profileName(cfg), limit: String(limit) })
  if (cursor) q.set('cursor', cursor)
  const { res, body } = await fetchJson(`${BASE}/uploadposts/media?${q}`, { headers: authHeaders(cfg), timeoutMs: 30000 })
  throwFor(res, 'the media list', body)
  const b = (body && typeof body === 'object' ? body : {}) as { media?: unknown; pagination?: { next_cursor?: unknown; has_more?: unknown } }
  const list = Array.isArray(b.media) ? (b.media as Array<Record<string, unknown>>) : []
  const str = (v: unknown) => (typeof v === 'string' && v.startsWith('http') ? v : null)
  const items = list
    .filter((m) => m.id)
    .map((m) => ({
      id: String(m.id),
      caption: String(m.caption || '').replace(/\s+/g, ' ').trim().slice(0, captionMax),
      at: typeof m.timestamp === 'string' ? m.timestamp : null,
      url: typeof m.permalink === 'string' ? m.permalink : null,
      thumb: str(m.thumbnail_url) ?? (m.media_type === 'VIDEO' ? null : str(m.media_url)),
      kind: typeof m.media_type === 'string' ? m.media_type : null,
    }))
  const next = typeof b.pagination?.next_cursor === 'string' && b.pagination.next_cursor && b.pagination.has_more !== false ? b.pagination.next_cursor : null
  return { items, next }
}

/** Recent posts of the connected account as the platform lists them, including posts made outside any tool. */
export async function listMedia(cfg: ProviderConfig, platform: string, limit = 12): Promise<MediaItem[]> {
  return (await listMediaPage(cfg, platform, limit)).items
}

export type PostMetrics = { metrics: Record<string, number>; url: string | null; platformPostId: string | null }

/** Metrics of one upload by the id Upload-Post gave us (request_id). Null when it has no numbers yet. */
export async function postAnalyticsByRequest(cfg: ProviderConfig, requestId: string, platform: string): Promise<PostMetrics | null> {
  const q = new URLSearchParams({ platform })
  const { res, body } = await fetchJson(`${BASE}/uploadposts/post-analytics/${encodeURIComponent(requestId)}?${q}`, {
    headers: authHeaders(cfg),
    timeoutMs: 25000,
  })
  if (res.status === 404 || res.status === 400) return null
  throwFor(res, 'the post analytics request', body)
  return parsePostAnalytics(body, platform)
}

/** Metrics of one live post by the platform's own post id. */
export async function postAnalyticsByPostId(cfg: ProviderConfig, platformPostId: string, platform: string): Promise<PostMetrics | null> {
  const q = new URLSearchParams({ platform_post_id: platformPostId, platform, user: profileName(cfg) })
  const { res, body } = await fetchJson(`${BASE}/uploadposts/post-analytics?${q}`, { headers: authHeaders(cfg), timeoutMs: 25000 })
  if (res.status === 404 || res.status === 400) return null
  throwFor(res, 'the post analytics request', body)
  return parsePostAnalytics(body, platform)
}

function parsePostAnalytics(body: unknown, platform: string): PostMetrics | null {
  const b = (body && typeof body === 'object' ? body : {}) as { platforms?: Record<string, Record<string, unknown>> }
  const p = b.platforms?.[platform] ?? Object.values(b.platforms ?? {})[0]
  if (!p) return null
  const m = (p.post_metrics && typeof p.post_metrics === 'object' ? p.post_metrics : {}) as Record<string, unknown>
  const metrics: Record<string, number> = {}
  for (const [k, v] of Object.entries(m)) {
    const n = typeof v === 'number' ? v : undefined
    if (n !== undefined && Number.isFinite(n)) metrics[k] = n
  }
  if (!Object.keys(metrics).length) return null
  return { metrics, url: typeof p.post_url === 'string' ? p.post_url : null, platformPostId: typeof p.platform_post_id === 'string' ? p.platform_post_id : null }
}

/** MarketOS network id -> Upload-Post platform id, or null when Upload-Post has no such platform. */
export function platformFromNetwork(network: string): string | null {
  const n = String(network || '').toLowerCase()
  const map: Record<string, string> = { linkedin_page: 'linkedin', twitter: 'x' }
  const p = map[n] ?? n
  const known = ['instagram', 'facebook', 'tiktok', 'linkedin', 'x', 'threads', 'youtube', 'pinterest', 'bluesky', 'telegram', 'mastodon']
  return known.includes(p) ? p : null
}

// ---------------------------------------------------------------------------
// Comments
// ---------------------------------------------------------------------------

export type RemoteComment = { id: string; text: string; author: string | null; at: string | null }

/** Platforms whose comments Upload-Post can list. */
export const COMMENT_PLATFORMS = ['instagram', 'facebook', 'youtube', 'linkedin', 'tiktok'] as const

export async function listPostComments(cfg: ProviderConfig, platform: string, postId: string, limit = 50): Promise<RemoteComment[]> {
  const q = new URLSearchParams({ platform, user: profileName(cfg), post_id: postId, limit: String(Math.min(Math.max(limit, 1), 100)) })
  const { res, body } = await fetchJson(`${BASE}/uploadposts/comments?${q}`, { headers: authHeaders(cfg), timeoutMs: 25000 })
  throwFor(res, 'the comments request', body)
  const list = ((body as { comments?: unknown[] })?.comments ?? []) as Array<Record<string, unknown>>
  const out: RemoteComment[] = []
  for (const c of list) {
    const id = String(c.id ?? '')
    const text = typeof c.text === 'string' ? c.text : typeof c.message === 'string' ? c.message : ''
    if (!id || !text) continue
    const u = (c.user && typeof c.user === 'object' ? c.user : c.from && typeof c.from === 'object' ? c.from : {}) as { username?: string; name?: string }
    out.push({ id, text: text.slice(0, 2000), author: (u.username || u.name || (typeof c.author === 'string' ? c.author : '') || null) as string | null, at: typeof c.timestamp === 'string' ? c.timestamp : typeof c.created_time === 'string' ? c.created_time : null })
  }
  return out
}

/** Public reply under a comment, written as the connected account. */
export async function replyToComment(cfg: ProviderConfig, platform: string, commentId: string, message: string, postId?: string): Promise<void> {
  const payload: Record<string, string> = { platform, user: profileName(cfg), comment_id: commentId, message }
  if (postId && platform === 'tiktok') payload.post_id = postId
  const { res, body } = await fetchJson(`${BASE}/uploadposts/comments/create`, {
    method: 'POST',
    headers: { ...authHeaders(cfg), 'content-type': 'application/json' },
    body: JSON.stringify(payload),
    timeoutMs: 25000,
  })
  const code = String((body as { error_code?: unknown } | undefined)?.error_code || '')
  if (code === 'tiktok_reconnect_required') throw new PublishError('Reconnect TikTok to allow comments, then try again.')
  throwFor(res, 'the reply', body)
}

/** Private reply (DM) to the author of an Instagram comment younger than 7 days. */
export async function privateReplyToComment(cfg: ProviderConfig, commentId: string, message: string): Promise<void> {
  const { res, body } = await fetchJson(`${BASE}/uploadposts/comments/reply`, {
    method: 'POST',
    headers: { ...authHeaders(cfg), 'content-type': 'application/json' },
    body: JSON.stringify({ platform: 'instagram', user: profileName(cfg), comment_id: commentId, message }),
    timeoutMs: 25000,
  })
  throwFor(res, 'the private reply', body)
}

export async function commentAction(cfg: ProviderConfig, platform: string, commentId: string, action: 'hide' | 'unhide' | 'like' | 'unlike' | 'pin' | 'unpin', postId?: string): Promise<void> {
  const payload: Record<string, string> = { platform, user: profileName(cfg), comment_id: commentId, action }
  if (postId && !action.endsWith('like')) payload.post_id = postId
  const { res, body } = await fetchJson(`${BASE}/uploadposts/comments/action`, {
    method: 'POST',
    headers: { ...authHeaders(cfg), 'content-type': 'application/json' },
    body: JSON.stringify(payload),
    timeoutMs: 25000,
  })
  throwFor(res, 'the comment action', body)
}

/** Delete a comment on one of our own posts. Platforms: instagram, facebook, youtube, linkedin, tiktok. */
export async function deleteComment(cfg: ProviderConfig, platform: string, commentId: string, postId?: string): Promise<void> {
  const payload: Record<string, string> = { platform, user: profileName(cfg), comment_id: commentId }
  if (platform === 'linkedin' && postId) payload.post_id = postId
  const { res, body } = await fetchJson(`${BASE}/uploadposts/comments/delete`, {
    method: 'POST',
    headers: { ...authHeaders(cfg), 'content-type': 'application/json' },
    body: JSON.stringify(payload),
    timeoutMs: 25000,
  })
  throwFor(res, 'deleting the comment', body)
}

export type BestTimes = { source: string; confidence: string | null; hours: Array<{ hour: number; score: number | null }> }

/** The best hours to publish on one network for this profile, in the given IANA time zone. */
export async function bestTimes(cfg: ProviderConfig, platform: string, timezone: string, top = 5): Promise<BestTimes> {
  const q = new URLSearchParams({ platform, profile_username: profileName(cfg), timezone, top: String(top) })
  const { res, body } = await fetchJson(`${BASE}/uploadposts/best-times?${q}`, { headers: authHeaders(cfg), timeoutMs: 30000 })
  throwFor(res, 'the best times', body)
  const b = body as { source?: unknown; confidence?: unknown; best_times?: Array<{ hour?: unknown; score?: unknown }> }
  return {
    source: String(b.source || 'none'),
    confidence: typeof b.confidence === 'string' ? b.confidence : null,
    hours: (Array.isArray(b.best_times) ? b.best_times : [])
      .map((h) => ({ hour: Number(h.hour), score: typeof h.score === 'number' ? h.score : null }))
      .filter((h) => Number.isInteger(h.hour) && h.hour >= 0 && h.hour <= 23),
  }
}

export type PlanUsage = { plan: string | null; unlimited: boolean; used: number | null; limit: number | null; remaining: number | null; resetsAt: string | null }

/** The plan name and the monthly upload allowance. Read only. */
export async function planUsage(cfg: ProviderConfig): Promise<PlanUsage> {
  const { res, body } = await fetchJson(`${BASE}/uploadposts/me`, { headers: authHeaders(cfg), timeoutMs: 20000 })
  throwFor(res, 'the plan', body)
  const b = body as { plan?: unknown; api_usage?: Record<string, unknown> | null }
  const u = b.api_usage ?? {}
  const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null)
  return { plan: typeof b.plan === 'string' ? b.plan : null, unlimited: u.unlimited === true, used: num(u.used), limit: num(u.limit), remaining: num(u.remaining), resetsAt: typeof u.resets_at === 'string' ? u.resets_at : null }
}

// ---------------------------------------------------------------------------
// Automatic replies (Instagram AutoDM rules, per-post comment monitors)
// ---------------------------------------------------------------------------

export type AutoRule = {
  id: string
  triggers: string[]
  keywords: string[]
  message: string
  buttons: Array<{ title: string; url: string }>
  cooldownHours: number
  status: string
  paused: boolean
  lastSentAt: string | null
  stats: Record<string, number>
}
export type AutoMonitor = {
  id: string
  platform: string
  postUrl: string | null
  message: string
  status: string
  paused: boolean
  active: boolean
  sent: number
  failed: number
  lastCheck: string | null
}

function strArr(v: unknown): string[] {
  return Array.isArray(v) ? v.map(String) : []
}

async function autoFetch(cfg: ProviderConfig, path: string, method: 'GET' | 'POST', payload?: Record<string, unknown>, what = 'the automation request') {
  const { res, body } = await fetchJson(`${BASE}/uploadposts/${path}`, {
    method,
    headers: method === 'POST' ? { ...authHeaders(cfg), 'content-type': 'application/json' } : authHeaders(cfg),
    ...(payload ? { body: JSON.stringify(payload) } : {}),
    timeoutMs: 25000,
  })
  const code = String((body as { error_code?: unknown } | undefined)?.error_code || '')
  if (code === 'rule_limit_reached') throw new PublishError('Instagram allows up to 10 automatic replies per account. Delete one first.')
  if (code === 'duplicate_rule') throw new PublishError('You already have an automatic reply with these settings.')
  if (code === 'reconnect_required' || code === 'webhook_subscription_failed') throw new PublishError('Reconnect Instagram, then try again.')
  if (code === 'account_rules_disabled') throw new PublishError('Automatic replies are switched off by the provider right now.')
  if (res.status === 429) throw new PublishError('Daily limit of new post monitors reached. Try again tomorrow.')
  throwFor(res, what, body)
  return body as Record<string, unknown>
}

export async function listAutoRules(cfg: ProviderConfig): Promise<{ enabled: boolean; rules: AutoRule[] }> {
  const b = await autoFetch(cfg, `autodms/rules?${new URLSearchParams({ profile_username: profileName(cfg) })}`, 'GET', undefined, 'the automatic replies')
  const rules = (Array.isArray(b.rules) ? b.rules : []) as Array<Record<string, unknown>>
  return {
    enabled: b.enabled !== false,
    rules: rules.map((r) => ({
      id: String(r.rule_id),
      triggers: strArr(r.triggers),
      keywords: strArr(r.trigger_keywords),
      message: String(r.reply_message || ''),
      buttons: (Array.isArray(r.buttons) ? r.buttons : []).map((x) => ({ title: String((x as { title?: unknown }).title || ''), url: String((x as { url?: unknown }).url || '') })),
      cooldownHours: Number(r.per_user_cooldown_hours ?? 24),
      status: String(r.status || ''),
      paused: r.is_paused === true,
      lastSentAt: typeof r.last_sent_at === 'string' ? r.last_sent_at : null,
      stats: (r.stats && typeof r.stats === 'object' ? r.stats : {}) as Record<string, number>,
    })),
  }
}

export async function createAutoRule(cfg: ProviderConfig, input: { message: string; triggers: string[]; keywords: string[]; buttons: Array<{ title: string; url: string }>; cooldownHours: number }): Promise<void> {
  await autoFetch(cfg, 'autodms/rules', 'POST', {
    profile_username: profileName(cfg),
    reply_message: input.message,
    triggers: input.triggers,
    trigger_keywords: input.keywords,
    ...(input.buttons.length ? { buttons: input.buttons } : {}),
    per_user_cooldown_hours: input.cooldownHours,
  }, 'creating the automatic reply')
}

export async function setAutoRuleState(cfg: ProviderConfig, ruleId: string, action: 'pause' | 'resume' | 'delete'): Promise<void> {
  await autoFetch(cfg, `autodms/rules/${action}`, 'POST', { rule_id: ruleId }, 'the automatic reply')
}

export async function listAutoMonitors(cfg: ProviderConfig): Promise<AutoMonitor[]> {
  const b = await autoFetch(cfg, 'autodms/status', 'GET', undefined, 'the post monitors')
  const user = profileName(cfg)
  return ((Array.isArray(b.monitors) ? b.monitors : []) as Array<Record<string, unknown>>)
    .filter((m) => !m.profile_username || m.profile_username === user)
    .map((m) => {
      const st = (m.stats && typeof m.stats === 'object' ? m.stats : {}) as Record<string, number>
      return {
        id: String(m.monitor_id),
        platform: String(m.platform || ''),
        postUrl: typeof m.post_url === 'string' ? m.post_url : typeof m.post_id === 'string' ? m.post_id : null,
        message: String(m.reply_message || ''),
        status: String(m.status || ''),
        paused: m.is_paused === true,
        active: m.is_active === true,
        sent: Number(st.successful_replies || 0),
        failed: Number(st.failed_replies || 0),
        lastCheck: typeof m.last_check === 'string' ? m.last_check : null,
      }
    })
}

export async function startAutoMonitor(cfg: ProviderConfig, input: { platform: string; postUrl: string; message: string; keywords: string[]; buttons: Array<{ title: string; url: string }> }): Promise<void> {
  await autoFetch(cfg, 'autodms/start', 'POST', {
    platform: input.platform,
    profile_username: profileName(cfg),
    post_url: input.postUrl,
    reply_message: input.message,
    ...(input.keywords.length ? { trigger_keywords: input.keywords } : {}),
    ...(input.platform === 'instagram' && input.buttons.length ? { buttons: input.buttons } : {}),
  }, 'starting the post monitor')
}

export async function setAutoMonitorState(cfg: ProviderConfig, id: string, action: 'pause' | 'resume' | 'stop' | 'delete'): Promise<void> {
  await autoFetch(cfg, `autodms/${action}`, 'POST', { monitor_id: id }, 'the post monitor')
}

// ---------------------------------------------------------------------------
// Take a live post down
// ---------------------------------------------------------------------------

/** Platforms where Upload-Post can delete an already published post. Instagram, Threads and TikTok cannot. */
export const UNPUBLISH_PLATFORMS = ['facebook', 'youtube', 'x', 'linkedin', 'pinterest', 'bluesky', 'telegram', 'google_business'] as const

export async function unpublishPost(cfg: ProviderConfig, platform: string, postId: string): Promise<void> {
  const { res, body } = await fetchJson(`${BASE}/uploadposts/posts/unpublish`, {
    method: 'POST',
    headers: { ...authHeaders(cfg), 'content-type': 'application/json' },
    body: JSON.stringify({ platform, user: profileName(cfg), post_id: postId }),
    timeoutMs: 30000,
  })
  throwFor(res, 'removing the post', body)
}

// ---------------------------------------------------------------------------
// Direct messages (live, nothing is stored on our side)
// ---------------------------------------------------------------------------

export const DM_PLATFORMS = ['instagram', 'bluesky', 'telegram'] as const

export type DmMessage = { id: string; text: string; at: string | null; mine: boolean }
export type DmConversation = { id: string; with: string; withId: string | null; messages: DmMessage[]; unread: number }

function asArray(v: unknown): Array<Record<string, unknown>> {
  if (Array.isArray(v)) return v as Array<Record<string, unknown>>
  if (v && typeof v === 'object' && Array.isArray((v as { data?: unknown }).data)) return (v as { data: Array<Record<string, unknown>> }).data
  return []
}

/** `ownHandle` lets us tell which participant is the connected account (Instagram does not say). */
export async function listDmConversations(cfg: ProviderConfig, platform: string, ownHandle: string | null): Promise<DmConversation[]> {
  const q = new URLSearchParams({ platform, user: profileName(cfg), limit: '25' })
  const { res, body } = await fetchJson(`${BASE}/uploadposts/dms/conversations?${q}`, { headers: authHeaders(cfg), timeoutMs: 30000 })
  const code = String((body as { error_code?: unknown } | undefined)?.error_code || '')
  if (code === 'bluesky_dm_scope_missing') throw new PublishError('Reconnect Bluesky with an app password that allows direct messages.')
  if (code === 'telegram_updates_not_enabled') throw new PublishError('Telegram messages are not switched on for this bot yet.')
  throwFor(res, 'the messages request', body)
  const list = asArray((body as { conversations?: unknown })?.conversations)
  const own = (ownHandle || '').replace(/^@/, '').toLowerCase()
  const out: DmConversation[] = []
  for (const c of list) {
    const id = String(c.id ?? '')
    if (!id) continue
    const parts = asArray(c.participants)
    const other = parts.find((p) => String(p.username ?? p.handle ?? '').replace(/^@/, '').toLowerCase() !== own) ?? parts[0]
    const otherName = String(other?.username ?? other?.handle ?? other?.name ?? other?.display_name ?? 'Contact')
    const otherId = other?.id != null ? String(other.id) : null
    const msgs: DmMessage[] = asArray(c.messages)
      .map((m) => {
        const from = (m.from && typeof m.from === 'object' ? m.from : {}) as { username?: string; id?: string }
        const text = String(m.message ?? m.text ?? '')
        const dir = String(m.direction ?? '')
        const mine = dir ? dir === 'outgoing' || dir === 'outbound' : !!own && String(from.username ?? '').toLowerCase() === own
        return { id: String(m.id ?? ''), text, at: typeof (m.created_time ?? m.sent_at ?? m.timestamp) === 'string' ? String(m.created_time ?? m.sent_at ?? m.timestamp) : null, mine }
      })
      .filter((m) => m.text)
      .sort((a, b) => String(a.at ?? '').localeCompare(String(b.at ?? '')))
    out.push({ id, with: otherName, withId: otherId, messages: msgs.slice(-30), unread: Number(c.unread_count ?? 0) || 0 })
  }
  return out
}

/** Map the editor's per-channel settings onto the fields Upload-Post documents for each platform. */
function applySettings(form: FormData, platform: string, raw: Record<string, string | boolean | number> | undefined, hasVideo: boolean) {
  if (!raw) return
  const s = raw
  const on = (k: string) => s[k] === true
  const str = (k: string) => (typeof s[k] === 'string' ? String(s[k]) : '')
  const num = (k: string) => (typeof s[k] === 'number' ? String(s[k]) : '')
  if (platform === 'instagram') {
    if (hasVideo && 'shareToFeed' in s) form.append('share_to_feed', on('shareToFeed') ? 'true' : 'false')
    if (str('collaborators')) form.append('collaborators', str('collaborators').replace(/@/g, ''))
    if (str('userTags')) form.append('user_tags', str('userTags').replace(/@/g, ''))
    if (str('locationId')) form.append('location_id', str('locationId'))
    if (hasVideo && num('coverOffset')) form.append('thumb_offset', num('coverOffset'))
  } else if (platform === 'tiktok') {
    if (str('privacy')) form.append('privacy_level', str('privacy'))
    if (on('disableComment')) form.append('disable_comment', 'true')
    if (hasVideo && on('disableDuet')) form.append('disable_duet', 'true')
    if (hasVideo && on('disableStitch')) form.append('disable_stitch', 'true')
    if (hasVideo && on('isAigc')) form.append('is_aigc', 'true')
    if (on('brandOrganic')) form.append('brand_organic_toggle', 'true')
    if (on('brandContent')) form.append('brand_content_toggle', 'true')
    if (hasVideo && num('coverTimestamp')) form.append('cover_timestamp', num('coverTimestamp'))
  } else if (platform === 'linkedin') {
    if (str('visibility')) form.append('visibility', str('visibility'))
  } else if (platform === 'youtube' && hasVideo) {
    if (str('ytTitle')) form.append('youtube_title', str('ytTitle'))
    for (const tag of str('ytTags').split(',').map((x) => x.trim().replace(/^#/, '')).filter(Boolean).slice(0, 30)) form.append('tags[]', tag)
    if (str('privacyStatus')) form.append('privacyStatus', str('privacyStatus'))
    if (on('madeForKids')) form.append('selfDeclaredMadeForKids', 'true')
  }
}

export async function sendDm(cfg: ProviderConfig, platform: string, input: { conversationId: string; recipientId: string | null; text: string }): Promise<void> {
  const payload: Record<string, string> = { platform, user: profileName(cfg), message: input.text }
  if (platform === 'bluesky') payload.conversation_id = input.conversationId
  else if (input.recipientId) payload.recipient_id = input.recipientId
  else throw new PublishError('Could not find who to reply to')
  const { res, body } = await fetchJson(`${BASE}/uploadposts/dms/send`, {
    method: 'POST',
    headers: { ...authHeaders(cfg), 'content-type': 'application/json' },
    body: JSON.stringify(payload),
    timeoutMs: 30000,
  })
  if (res.status === 504) throw new PublishError('The message may have been sent. Refresh and check before sending again.')
  throwFor(res, 'sending the message', body)
}
