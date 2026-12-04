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
  thumb: string | null
  kind: string | null
}
export interface MyPosts {
  available: boolean
  fetchedAt: string
  posts: MyPost[]
  errors: string[]
  platforms: string[]
  page: number
  pageSize: number
  hasMore: boolean
}

const TTL_MS = 5 * 60 * 1000
type Buf = { items: MyPost[]; next: string | null; done: boolean; error?: string }
type Entry = { exp: number; fetchedAt: string; platforms: string[]; bufs: Map<string, Buf> }
const cache = new Map<string, Entry>()
const mcache = new Map<string, { exp: number; value: Record<string, number> | null }>()

async function cfgFor(workspaceId: string) {
  const up = await import('@/lib/publishing/uploadpost')
  const conn = await import('@/lib/publishing/uploadpost-connect')
  const creds = await up.uploadPostCreds()
  if (!creds) return null
  return { up, cfg: { apiKey: creds.apiKey, user: conn.profileNameForWorkspace(workspaceId), platform: 'instagram' } }
}

const PAGE_FETCH = 20
const ts = (p: MyPost) => (p.at ? Date.parse(p.at) : 0)

/** The account's own posts, one page at a time, newest first, across all channels or one. Pages are filled from the platforms' cursors on demand. */
export async function getMyPosts(ctx: ApiCtx | null, workspaceId: string, refresh?: boolean, page = 0, pageSize = 10, platform?: string): Promise<MyPosts> {
  requireUserCtx(ctx)
  await requireWorkspaceAccessCtx(ctx, workspaceId, 'analytics')
  const ws = String(workspaceId)
  const size = Math.min(30, Math.max(5, Math.floor(Number(pageSize)) || 10))
  const pg = Math.max(0, Math.floor(Number(page)) || 0)
  const c = await cfgFor(ws)
  if (!c) return { available: false, fetchedAt: new Date().toISOString(), posts: [], errors: [], platforms: [], page: 0, pageSize: size, hasMore: false }
  let e = cache.get(ws)
  if (refresh || !e || e.exp < Date.now()) {
    const accs = await prisma.socialAccount.findMany({ where: { workspaceId: ws, status: 'active', externalId: { startsWith: 'ws_' } }, select: { network: true } })
    const platforms = [...new Set(accs.map((a) => c.up.platformFromNetwork(a.network)).filter((p): p is string => !!p))]
    e = { exp: Date.now() + TTL_MS, fetchedAt: new Date().toISOString(), platforms, bufs: new Map() }
    if (cache.size > 200) cache.clear()
    cache.set(ws, e)
  }
  const entry = e
  const active = platform && entry.platforms.includes(platform) ? [platform] : entry.platforms
  const fetchMore = async (pl: string) => {
    const b: Buf = entry.bufs.get(pl) ?? { items: [], next: null, done: false }
    try {
      const r = await c.up.listMediaPage(c.cfg, pl, PAGE_FETCH, b.next, 400)
      b.items.push(...r.items.map((m) => ({ id: m.id, platform: pl, caption: m.caption, at: m.at, url: m.url, thumb: m.thumb ?? null, kind: m.kind ?? null })))
      b.next = r.next
      if (!r.next || r.items.length === 0) b.done = true
    } catch (err) {
      b.done = true
      b.error = `${pl}: ${(err instanceof Error ? err.message : 'failed').slice(0, 120)}`
    }
    entry.bufs.set(pl, b)
  }
  for (const pl of active) if (!entry.bufs.has(pl)) await fetchMore(pl)
  const target = (pg + 1) * size + 1 // one extra item tells us whether a next page exists
  const merged = () => active.flatMap((pl) => entry.bufs.get(pl)?.items ?? []).sort((a, b) => ts(b) - ts(a))
  for (let i = 0; i < 15; i++) {
    const m = merged()
    const open = active.filter((pl) => !entry.bufs.get(pl)?.done)
    if (!open.length) break
    const cut = m.length >= target ? ts(m[target - 1]) : -1
    // A platform still has older posts to give; they can only matter while its last known post is newer than the cut.
    const need = open.filter((pl) => { const it = entry.bufs.get(pl)!.items; return m.length < target || (it.length > 0 && ts(it[it.length - 1]) >= cut) })
    if (!need.length) break
    await Promise.all(need.map(fetchMore))
  }
  const m = merged()
  const errors = [...entry.bufs.values()].map((b) => b.error).filter((x): x is string => !!x)
  return {
    available: true,
    fetchedAt: entry.fetchedAt,
    posts: m.slice(pg * size, (pg + 1) * size),
    errors,
    platforms: entry.platforms,
    page: pg,
    pageSize: size,
    hasMore: m.length > (pg + 1) * size,
  }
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
