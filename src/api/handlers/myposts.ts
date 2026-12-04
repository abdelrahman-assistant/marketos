import type { ApiCtx } from '../context'
import { requireUserCtx, requireWorkspaceAccessCtx } from '../guards'
import type { Handler } from '../rpc'
import { prisma } from '@/lib/prisma'

export interface MyPost {
  id: string
  platform: string
  caption: string
  at: string | null
  url: string | null
}
export interface MyPosts {
  available: boolean
  fetchedAt: string
  posts: MyPost[]
  errors: string[]
}

const TTL_MS = 5 * 60 * 1000
const cache = new Map<string, { exp: number; value: MyPosts }>()
const mcache = new Map<string, { exp: number; value: Record<string, number> | null }>()

async function cfgFor(workspaceId: string) {
  const up = await import('@/lib/publishing/uploadpost')
  const conn = await import('@/lib/publishing/uploadpost-connect')
  const creds = await up.uploadPostCreds()
  if (!creds) return null
  return { up, cfg: { apiKey: creds.apiKey, user: conn.profileNameForWorkspace(workspaceId), platform: 'instagram' } }
}

/** Recent posts of every connected channel, as the platforms list them (includes posts made outside MarketOS). */
export async function getMyPosts(ctx: ApiCtx | null, workspaceId: string, refresh?: boolean): Promise<MyPosts> {
  requireUserCtx(ctx)
  await requireWorkspaceAccessCtx(ctx, workspaceId, 'analytics')
  const ws = String(workspaceId)
  const hit = cache.get(ws)
  if (!refresh && hit && hit.exp > Date.now()) return hit.value
  const c = await cfgFor(ws)
  if (!c) return { available: false, fetchedAt: new Date().toISOString(), posts: [], errors: [] }
  const accs = await prisma.socialAccount.findMany({ where: { workspaceId: ws, status: 'active', externalId: { startsWith: 'ws_' } }, select: { network: true } })
  const platforms = [...new Set(accs.map((a) => c.up.platformFromNetwork(a.network)).filter((p): p is string => !!p))]
  const posts: MyPost[] = []
  const errors: string[] = []
  for (const platform of platforms) {
    try {
      for (const m of await c.up.listMedia(c.cfg, platform, 12)) posts.push({ id: m.id, platform, caption: m.caption, at: m.at, url: m.url })
    } catch (e) {
      errors.push(`${platform}: ${(e instanceof Error ? e.message : 'failed').slice(0, 120)}`)
    }
  }
  posts.sort((a, b) => (b.at ? Date.parse(b.at) : 0) - (a.at ? Date.parse(a.at) : 0))
  const value = { available: true, fetchedAt: new Date().toISOString(), posts, errors }
  if (cache.size > 200) cache.clear()
  cache.set(ws, { exp: Date.now() + TTL_MS, value })
  return value
}

/** Numbers of one post (views, likes, comments...). Cached 30 minutes. */
export async function getMyPostMetrics(ctx: ApiCtx | null, workspaceId: string, platform: string, postId: string): Promise<{ metrics: Record<string, number> | null }> {
  requireUserCtx(ctx)
  await requireWorkspaceAccessCtx(ctx, workspaceId, 'analytics')
  const key = `${workspaceId}:${platform}:${postId}`
  const hit = mcache.get(key)
  if (hit && hit.exp > Date.now()) return { metrics: hit.value }
  const c = await cfgFor(String(workspaceId))
  if (!c) return { metrics: null }
  const r = await c.up.postAnalyticsByPostId(c.cfg, String(postId), String(platform)).catch(() => null)
  const value = r?.metrics ?? null
  if (mcache.size > 2000) mcache.clear()
  mcache.set(key, { exp: Date.now() + 30 * 60 * 1000, value })
  return { metrics: value }
}

export const mypostsHandlers: Record<string, Handler> = {
  getMyPosts: getMyPosts as unknown as Handler,
  getMyPostMetrics: getMyPostMetrics as unknown as Handler,
}
