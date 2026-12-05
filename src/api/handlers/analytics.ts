import { prisma } from '@/lib/prisma'
import { cacheGetJson, cacheSetJson } from '@/lib/cache-json'
import type { ApiCtx } from '../context'
import { requireUserCtx, requireWorkspaceAccessCtx } from '../guards'
import type { Handler } from '../rpc'

export interface AccountAnalytics {
  platform: string
  handle: string | null
  metrics: import('@/lib/publishing/uploadpost').AccountMetrics | null
  error: string | null
}

export interface PostAnalytics {
  jobId: string
  title: string
  platform: string
  publishedAt: string | null
  url: string | null
  metrics: Record<string, number> | null
}

export interface WorkspaceAnalytics {
  /** false when Upload-Post is not installed or the workspace has no channel connected. */
  available: boolean
  reason: 'not_configured' | 'no_channels' | 'provider_error' | null
  message: string | null
  fetchedAt: string
  accounts: AccountAnalytics[]
  posts: PostAnalytics[]
  totals: { followers: number; views: number; reach: number; likes: number; comments: number; shares: number; saves: number }
}

const TTL_MS = 15 * 60 * 1000
const CACHE_MAX = 500
const cache = new Map<string, { exp: number; sig: string; value: WorkspaceAnalytics }>()

/**
 * Cheap fingerprint of a workspace's connected channels. A new connection or a
 * disconnect changes it, so cached numbers are never served for a channel set
 * that no longer matches (that used to leave a freshly connected channel
 * invisible until the 15-minute TTL ran out).
 */
async function accountsSignature(workspaceId: string): Promise<string> {
  const agg = await prisma.socialAccount.aggregate({
    where: { workspaceId },
    _count: { _all: true },
    _max: { updatedAt: true },
  })
  return `${agg._count._all}:${agg._max.updatedAt ? agg._max.updatedAt.getTime() : 0}`
}
const postCache = new Map<string, { exp: number; value: { metrics: Record<string, number>; url: string | null } | null }>()

function setCapped<V>(m: Map<string, V>, k: string, v: V) {
  if (m.size >= CACHE_MAX) {
    const first = m.keys().next().value
    if (first !== undefined) m.delete(first)
  }
  m.set(k, v)
}

const EMPTY_TOTALS = { followers: 0, views: 0, reach: 0, likes: 0, comments: 0, shares: 0, saves: 0 }

function empty(reason: WorkspaceAnalytics['reason'], message: string): WorkspaceAnalytics {
  return { available: false, reason, message, fetchedAt: new Date().toISOString(), accounts: [], posts: [], totals: { ...EMPTY_TOTALS } }
}

/** Pick the engagement numbers out of a platform's per-post metrics, whatever it calls them. */
export function normalizePostMetrics(m: Record<string, number>): Record<string, number> {
  const pick = (...keys: string[]) => {
    for (const k of keys) if (typeof m[k] === 'number') return m[k]
    return undefined
  }
  const out: Record<string, number> = {}
  const views = pick('views', 'impressions', 'view_count', 'video_views', 'plays', 'post_impressions')
  const reach = pick('reach', 'post_reach')
  const likes = pick('likes', 'like_count', 'reactions', 'post_reactions')
  const comments = pick('comments', 'comment_count', 'replies')
  const shares = pick('shares', 'share_count', 'reposts', 'retweets')
  const saves = pick('saves', 'saved', 'bookmarks')
  if (views !== undefined) out.views = views
  if (reach !== undefined) out.reach = reach
  if (likes !== undefined) out.likes = likes
  if (comments !== undefined) out.comments = comments
  if (shares !== undefined) out.shares = shares
  if (saves !== undefined) out.saves = saves
  return out
}

async function mapLimit<T, R>(items: T[], limit: number, fn: (x: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length)
  let i = 0
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (i < items.length) {
        const idx = i++
        out[idx] = await fn(items[idx])
      }
    }),
  )
  return out
}

const refreshing = new Set<string>()

export async function loadWorkspaceAnalytics(workspaceId: string, force = false): Promise<WorkspaceAnalytics> {
  const hit = cache.get(workspaceId)
  let channelsJustChanged = false
  if (!force && !hit) {
    // Another worker may already have paid the provider cost for this workspace.
    const shared = await cacheGetJson<{ sig: string; value: WorkspaceAnalytics }>(`ana:${workspaceId}`)
    if (shared && shared.value) {
      const sig = await accountsSignature(workspaceId)
      if (sig === shared.sig) {
        setCapped(cache, workspaceId, { exp: Date.now() + TTL_MS, sig, value: shared.value })
        return shared.value
      }
    }
  }
  if (!force && hit) {
    const sig = await accountsSignature(workspaceId)
    // Channel set changed (connected, disconnected, reconnected): refetch now so
    // the new channel is on the page instead of waiting for the TTL.
    if (sig === hit.sig) {
      if (hit.exp > Date.now()) return hit.value
      // Stale is better than slow: show what we have and refresh behind the page.
      if (!refreshing.has(workspaceId)) {
        refreshing.add(workspaceId)
        void loadWorkspaceAnalytics(workspaceId, true)
          .catch(() => undefined)
          .finally(() => refreshing.delete(workspaceId))
      }
      return hit.value
    }
    channelsJustChanged = true
  }

  const up = await import('@/lib/publishing/uploadpost')
  const conn = await import('@/lib/publishing/uploadpost-connect')
  const creds = await up.uploadPostCreds()
  if (!creds) return empty('not_configured', 'Analytics are not switched on for this platform yet.')
  const cfg = { apiKey: creds.apiKey, user: conn.profileNameForWorkspace(workspaceId), platform: 'instagram' }

  let profile: Awaited<ReturnType<typeof up.getProfile>> | null = null
  try {
    profile = await up.getProfile(cfg)
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Could not reach Upload-Post'
    if (/does not exist|not found/i.test(msg)) return empty('no_channels', 'Connect a channel to see numbers.')
    return empty('provider_error', msg.slice(0, 200))
  }
  const social = (profile.social_accounts ?? {}) as Record<string, { handle?: string; username?: string; display_name?: string; reauth_required?: boolean } | string>
  const connected = Object.entries(social)
    .filter(([, v]) => v && typeof v === 'object' && !(v as { reauth_required?: boolean }).reauth_required)
    .map(([k, v]) => ({ platform: k, handle: ((v as { handle?: string; username?: string; display_name?: string }).handle || (v as { username?: string }).username || (v as { display_name?: string }).display_name || null) as string | null }))
  if (!connected.length) return empty('no_channels', 'Connect a channel to see numbers.')

  let fbPageId = ''
  if (connected.some((c) => c.platform === 'facebook')) {
    try {
      fbPageId = (await up.listFacebookPages(cfg)).selectedPageId || ''
    } catch {
      fbPageId = ''
    }
  }
  const noFbPage = connected.some((c) => c.platform === 'facebook') && !fbPageId

  // One call per platform so a single failing platform never hides the rest.
  const accounts: AccountAnalytics[] = await mapLimit(connected, 3, async (c) => {
    if (c.platform === 'facebook' && noFbPage) {
      return { platform: c.platform, handle: c.handle, metrics: null, error: 'Choose the Facebook Page in Channels to see its numbers.' }
    }
    try {
      const r = await up.accountAnalytics(cfg, [c.platform], { facebookPageId: fbPageId || undefined })
      const m = r[c.platform]
      if (!m) return { platform: c.platform, handle: c.handle, metrics: null, error: 'No numbers yet for this channel.' }
      if (m.error) return { platform: c.platform, handle: c.handle, metrics: null, error: m.error }
      return { platform: c.platform, handle: c.handle, metrics: m, error: null }
    } catch (e) {
      return { platform: c.platform, handle: c.handle, metrics: null, error: (e instanceof Error ? e.message : 'Could not load numbers').slice(0, 200) }
    }
  })

  // Per post: the last published Upload-Post jobs of this workspace.
  const since = new Date(Date.now() - 90 * 24 * 3600 * 1000)
  const jobs = await prisma.publishJob.findMany({
    where: { workspaceId, accountId: { in: await (await import('@/lib/publishing/up-jobs')).uploadPostAccountIds(workspaceId) }, status: 'published', externalId: { not: null }, publishedAt: { gte: since } },
    orderBy: { publishedAt: 'desc' },
    take: 8,
    select: { id: true, text: true, externalId: true, externalUrl: true, publishedAt: true, contentId: true },
  })
  const contentIds = jobs.map((j) => j.contentId).filter((x): x is string => !!x)
  const contents = contentIds.length
    ? await prisma.content.findMany({ where: { id: { in: contentIds } }, select: { id: true, title: true, platform: true } })
    : []
  const byContent = new Map(contents.map((c) => [c.id, c]))
  const connectedSet = new Set(connected.map((c) => c.platform))

  const posts: PostAnalytics[] = await mapLimit(jobs, 5, async (j) => {
    const content = j.contentId ? byContent.get(j.contentId) : undefined
    const platform = up.platformFromNetwork(content?.platform || '') || ''
    const title = (content?.title || j.text || '').replace(/\s+/g, ' ').trim().slice(0, 90) || 'Post'
    const base: PostAnalytics = {
      jobId: j.id,
      title,
      platform: platform || (content?.platform ?? ''),
      publishedAt: j.publishedAt ? j.publishedAt.toISOString() : null,
      url: j.externalUrl,
      metrics: null,
    }
    if (!platform || !connectedSet.has(platform)) return base
    const ck = `${workspaceId}:${j.id}`
    const ph = postCache.get(ck)
    let found = ph && ph.exp > Date.now() && !force ? ph.value : undefined
    if (found === undefined) {
      try {
        let r = await up.postAnalyticsByRequest(cfg, String(j.externalId), platform)
        if (!r) {
          // A scheduled post has a job id; its platform post id is in the job result.
          const st = await up.uploadStatus(cfg, { jobId: String(j.externalId) }).catch(() => null)
          const pid = st?.results?.[platform]?.post_id
          if (pid) r = await up.postAnalyticsByPostId(cfg, String(pid), platform)
        }
        found = r ? { metrics: normalizePostMetrics(r.metrics), url: r.url } : null
      } catch {
        found = null
      }
      setCapped(postCache, ck, { exp: Date.now() + TTL_MS, value: found })
    }
    if (found) {
      base.metrics = Object.keys(found.metrics).length ? found.metrics : null
      if (!base.url && found.url) base.url = found.url
    }
    return base
  })

  // Keep one follower count per channel per day so growth can be drawn for platforms that give no history.
  try {
    const { recordFollowers } = await import('@/lib/follower-snapshots')
    for (const a of accounts) if (a.metrics) await recordFollowers(workspaceId, a.platform, a.metrics.followers)
  } catch {
    /* snapshots are best effort */
  }

  const totals = { ...EMPTY_TOTALS }
  for (const a of accounts) {
    const m = a.metrics
    if (!m) continue
    totals.followers += m.followers ?? 0
    totals.views += m.views ?? m.impressions ?? 0
    totals.reach += m.reach ?? 0
    totals.likes += m.likes ?? 0
    totals.comments += m.comments ?? 0
    totals.shares += m.shares ?? 0
    totals.saves += m.saves ?? 0
  }
  const value: WorkspaceAnalytics = { available: true, reason: null, message: null, fetchedAt: new Date().toISOString(), accounts, posts, totals }
  // A provider can take a moment to list a channel that was just connected, so a
  // result computed right after a change is cached briefly instead of for 15 minutes.
  const ttl = channelsJustChanged ? 60_000 : TTL_MS
  const sig = await accountsSignature(workspaceId)
  setCapped(cache, workspaceId, { exp: Date.now() + ttl, sig, value })
  void cacheSetJson(`ana:${workspaceId}`, { sig, value }, ttl / 1000)
  return value
}

export async function getWorkspaceAnalytics(ctx: ApiCtx | null, workspaceId: string, refresh?: boolean): Promise<WorkspaceAnalytics> {
  requireUserCtx(ctx)
  await requireWorkspaceAccessCtx(ctx, workspaceId, 'analytics')
  return loadWorkspaceAnalytics(String(workspaceId), !!refresh)
}

export const analyticsHandlers: Record<string, Handler> = {
  getWorkspaceAnalytics: getWorkspaceAnalytics as unknown as Handler,
}
