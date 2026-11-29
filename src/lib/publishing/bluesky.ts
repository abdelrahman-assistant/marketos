import { PublishError, fetchJson, type Publisher, type ProviderConfig } from './types'

const SERVICE = 'https://bsky.social/xrpc' // fixed host: no user-controlled URL (no SSRF)
export const BSKY_MAX_GRAPHEMES = 300

function graphemes(s: string): number {
  try {
    return [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(s)].length
  } catch {
    return [...s].length
  }
}

async function session(cfg: ProviderConfig) {
  const identifier = (cfg.handle || '').trim().replace(/^@/, '')
  const password = cfg.appPassword || ''
  if (!identifier || !password) throw new PublishError('Bluesky handle and app password are required')
  const { res, body } = await fetchJson(`${SERVICE}/com.atproto.server.createSession`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ identifier, password }),
  })
  if (res.status === 401 || res.status === 400) throw new PublishError('Bluesky rejected the handle or app password')
  if (res.status === 429 || res.status >= 500) throw new PublishError('Bluesky is busy, will retry', true)
  if (!res.ok) throw new PublishError(`Bluesky login failed (${res.status})`)
  return { did: String(body.did), handle: String(body.handle), jwt: String(body.accessJwt) }
}

/** Facets make URLs clickable. Offsets are UTF-8 byte offsets per the AT Protocol. */
export function linkFacets(text: string) {
  const enc = new TextEncoder()
  const facets: unknown[] = []
  const re = /https?:\/\/[^\s]+[^\s.,;:!?)\]'"]/g
  let m: RegExpExecArray | null
  while ((m = re.exec(text))) {
    const byteStart = enc.encode(text.slice(0, m.index)).length
    facets.push({
      index: { byteStart, byteEnd: byteStart + enc.encode(m[0]).length },
      features: [{ $type: 'app.bsky.richtext.facet#link', uri: m[0] }],
    })
  }
  return facets
}

export const blueskyPublisher: Publisher = {
  spec: {
    id: 'bluesky',
    name: 'Bluesky',
    description: 'Direct posting through the AT Protocol. Free. Best for testing the full flow.',
    descriptionAr: 'نشر مباشر عبر Bluesky. مجاني. مناسب لتجربة الدورة كاملة.',
    implemented: true,
    nativeScheduling: false,
    docsUrl: 'https://bsky.app/settings/app-passwords',
    fields: [
      { key: 'handle', label: 'Handle', labelAr: 'اسم الحساب', secret: false, required: true, placeholder: 'name.bsky.social' },
      {
        key: 'appPassword', label: 'App password', labelAr: 'كلمة مرور التطبيق', secret: true, required: true, placeholder: 'xxxx-xxxx-xxxx-xxxx',
        help: 'Create it in Bluesky: Settings, Privacy and security, App passwords. Never use your main password.',
        helpAr: 'أنشئها من Bluesky: الإعدادات، الخصوصية والأمان، كلمات مرور التطبيقات. لا تستخدم كلمة المرور الأساسية.',
      },
    ],
  },
  async check(cfg) {
    try {
      const s = await session(cfg)
      return { ok: true, account: `@${s.handle}` }
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : 'Check failed' }
    }
  },
  async publish(cfg, post) {
    const text = post.text.trim()
    if (!text) throw new PublishError('Post text is empty')
    if (graphemes(text) > BSKY_MAX_GRAPHEMES) throw new PublishError(`Bluesky posts are limited to ${BSKY_MAX_GRAPHEMES} characters`)
    const s = await session(cfg)
    const record: Record<string, unknown> = { $type: 'app.bsky.feed.post', text, createdAt: new Date().toISOString() }
    const facets = linkFacets(text)
    if (facets.length) record.facets = facets
    const { res, body } = await fetchJson(`${SERVICE}/com.atproto.repo.createRecord`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${s.jwt}` },
      body: JSON.stringify({ repo: s.did, collection: 'app.bsky.feed.post', record }),
    })
    if (res.status === 429 || res.status >= 500) throw new PublishError('Bluesky is busy, will retry', true)
    if (!res.ok) throw new PublishError(`Bluesky refused the post (${res.status})`)
    const uri = String(body.uri || '')
    const rkey = uri.split('/').pop() || ''
    return { externalId: uri, externalUrl: rkey ? `https://bsky.app/profile/${s.handle}/post/${rkey}` : undefined }
  },
}
