import { NodeOAuthClient, type NodeSavedSession, type NodeSavedState } from '@atproto/oauth-client-node'
import { requestLocalLock } from '@atproto/oauth-client'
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
export function blueskyOAuth(): NodeOAuthClient {
  if (!client) {
    client = new NodeOAuthClient({
      clientMetadata: blueskyClientMetadata(),
      stateStore: store<NodeSavedState>('state', 15 * 60_000),
      sessionStore: store<NodeSavedSession>('session', null),
      requestLock: requestLocalLock,
    })
  }
  return client
}

/** Publish a text post with an OAuth session (DPoP handled by the session). */
export async function publishWithOAuth(did: string, text: string, record: Record<string, unknown>) {
  const session = await blueskyOAuth().restore(did)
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
