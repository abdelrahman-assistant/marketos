import type { NodeOAuthClient, NodeSavedSession, NodeSavedState } from '@atproto/oauth-client-node'
import { prisma } from '@/lib/prisma'
import { blueskyClientMetadata } from '@/lib/atproto-metadata'

function store<T>(kind: string, ttlMs: number | null) {
  return {
    async get(key: string): Promise<T | undefined> {
      const row = await prisma.oauthKv.findUnique({ where: { kind_key: { kind, key } } })
      if (!row) return undefined
      if (row.expiresAt && row.expiresAt < new Date()) return undefined
      return JSON.parse(row.value) as T
    },
    async set(key: string, value: T): Promise<void> {
      const expiresAt = ttlMs ? new Date(Date.now() + ttlMs) : null
      await prisma.oauthKv.upsert({
        where: { kind_key: { kind, key } },
        create: { kind, key, value: JSON.stringify(value), expiresAt },
        update: { value: JSON.stringify(value), expiresAt },
      })
    },
    async del(key: string): Promise<void> {
      await prisma.oauthKv.deleteMany({ where: { kind, key } })
    },
  }
}

let client: NodeOAuthClient | null = null
export async function blueskyOAuth(): Promise<NodeOAuthClient> {
  if (!client) {
    // The atproto packages are ESM-only; a native ESM file is needed to load them from the CJS API.
    const { NodeOAuthClient: Client, requestLocalLock } = await import('./atproto-esm.mjs')
    client = new Client({
      clientMetadata: blueskyClientMetadata(),
      stateStore: store<NodeSavedState>('state', 15 * 60_000),
      sessionStore: store<NodeSavedSession>('session', null),
      requestLock: requestLocalLock,
    })
  }
  return client
}

/** Publish a text post with an OAuth session (DPoP handled by the session). */
export async function publishWithOAuth(did: string, text: string, record: Record<string, unknown>, images: { bytes: Buffer; mime: string; alt?: string }[] = []) {
  const session = await (await blueskyOAuth()).restore(did)
  if (images.length) {
    const embedImages: { alt: string; image: unknown }[] = []
    for (const img of images.slice(0, 4)) {
      let bytes = img.bytes
      let mime = img.mime
      if (bytes.length > 950_000) {
        try {
          const sharp = (await import('sharp')).default
          for (const q of [82, 70, 55, 40]) {
            bytes = await sharp(img.bytes).rotate().resize({ width: 2000, height: 2000, fit: 'inside', withoutEnlargement: true }).jpeg({ quality: q }).toBuffer()
            mime = 'image/jpeg'
            if (bytes.length <= 950_000) break
          }
        } catch { /* fall through to size check */ }
        if (bytes.length > 950_000) throw Object.assign(new Error('Image is too large for Bluesky'), { retryable: false, status: 400 })
      }
      const up = await session.fetchHandler('/xrpc/com.atproto.repo.uploadBlob', { method: 'POST', headers: { 'content-type': mime }, body: bytes as unknown as BodyInit })
      const ub = (await up.json().catch(() => ({}))) as { blob?: unknown; message?: string }
      if (!up.ok || !ub.blob) throw Object.assign(new Error(ub.message || `Image upload failed (${up.status})`), { retryable: up.status === 429 || up.status >= 500, status: up.status })
      embedImages.push({ alt: img.alt ?? '', image: ub.blob })
    }
    record = { ...record, embed: { $type: 'app.bsky.embed.images', images: embedImages } }
  }
  const res = await session.fetchHandler('/xrpc/com.atproto.repo.createRecord', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ repo: did, collection: 'app.bsky.feed.post', record: { ...record, text } }),
  })
  const body = (await res.json().catch(() => ({}))) as { uri?: string; error?: string; message?: string }
  if (!res.ok || !body.uri) {
    const retryable = res.status === 429 || res.status >= 500
    throw Object.assign(new Error(body.message || `Bluesky publish failed (${res.status})`), { retryable, status: res.status })
  }
  return { uri: body.uri }
}
