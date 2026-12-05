import type { ApiCtx } from '../context'
import { requireUserCtx, requireWorkspaceAccessCtx } from '../guards'
import type { Handler } from '../rpc'
import { loadWorkspaceAnalytics } from './analytics'
import { prisma } from '@/lib/prisma'
import { cacheGetJson, cacheSetJson } from '@/lib/cache-json'

type Dist = Array<{ label: string; pct: number }>

export interface ChannelAudience {
  platform: string
  handle: string | null
  growth: {
    state: 'ok' | 'collecting' | 'no_data'
    source: 'provider' | 'tracked'
    points: Array<{ date: string; total: number | null; gained: number | null; lost: number | null }>
    net: number | null
    gained: number | null
    lost: number | null
  }
  demographics: { state: 'ok' | 'unsupported' | 'no_data'; countries: Dist; cities: Dist; ages: Dist; genders: Dist }
  hours: { state: 'ok' | 'unsupported' | 'no_data'; items: Array<{ hour: number; online: number }>; best: number[] }
  range: { start: string; end: string } | null
}

export interface WorkspaceAudience {
  available: boolean
  fetchedAt: string
  channels: ChannelAudience[]
}

const TTL_MS = 6 * 60 * 60 * 1000
const CACHE_MAX = 300
const cache = new Map<string, { exp: number; sig: string; value: WorkspaceAudience }>()

/** Same channel fingerprint as analytics: a new connection must show up at once. */
async function accountsSignature(workspaceId: string): Promise<string> {
  const agg = await prisma.socialAccount.aggregate({
    where: { workspaceId },
    _count: { _all: true },
    _max: { updatedAt: true },
  })
  return `${agg._count._all}:${agg._max.updatedAt ? agg._max.updatedAt.getTime() : 0}`
}

const refreshingAudience = new Set<string>()

function refreshAudienceBehind(workspaceId: string) {
  if (refreshingAudience.has(workspaceId)) return
  refreshingAudience.add(workspaceId)
  void loadWorkspaceAudience(workspaceId, true)
    .catch(() => undefined)
    .finally(() => refreshingAudience.delete(workspaceId))
}

export async function loadWorkspaceAudience(workspaceId: string, force = false): Promise<WorkspaceAudience> {
  const hit = cache.get(workspaceId)
  if (!force && hit && hit.exp > Date.now() && (await accountsSignature(workspaceId)) === hit.sig) return hit.value
  if (!force && hit && (await accountsSignature(workspaceId)) === hit.sig) {
    // Stale is better than slow: the audience card shows the last numbers now and
    // the provider is asked again behind the page.
    refreshAudienceBehind(workspaceId)
    return hit.value
  }
  if (!force && !hit) {
    const shared = await cacheGetJson<{ sig: string; value: WorkspaceAudience }>(`aud:${workspaceId}`)
    if (shared && shared.value) {
      const sig = await accountsSignature(workspaceId)
      if (sig === shared.sig) {
        cache.set(workspaceId, { exp: Date.now() + TTL_MS, sig, value: shared.value })
        return shared.value
      }
    }
  }

  const base = await loadWorkspaceAnalytics(workspaceId, false)
  if (!base.available) return { available: false, fetchedAt: new Date().toISOString(), channels: [] }

  const up = await import('@/lib/publishing/uploadpost')
  const conn = await import('@/lib/publishing/uploadpost-connect')
  const { followerSeries } = await import('@/lib/follower-snapshots')
  const creds = await up.uploadPostCreds()
  if (!creds) return { available: false, fetchedAt: new Date().toISOString(), channels: [] }
  const cfg = { apiKey: creds.apiKey, user: conn.profileNameForWorkspace(workspaceId), platform: '' }

  const channels: ChannelAudience[] = []
  for (const a of base.accounts) {
    const ch: ChannelAudience = {
      platform: a.platform,
      handle: a.handle,
      growth: { state: 'no_data', source: 'tracked', points: [], net: null, gained: null, lost: null },
      demographics: { state: 'unsupported', countries: [], cities: [], ages: [], genders: [] },
      hours: { state: 'unsupported', items: [], best: [] },
      range: null,
    }
    let ins: Awaited<ReturnType<typeof up.audienceInsights>> = 'unsupported'
    try {
      ins = await up.audienceInsights(cfg, a.platform)
    } catch {
      ins = null
    }
    if (ins && ins !== 'unsupported') {
      ch.range = ins.range
      const has = ins.countries.length + ins.cities.length + ins.ages.length + ins.genders.length > 0
      ch.demographics = { state: has ? 'ok' : 'no_data', countries: ins.countries, cities: ins.cities, ages: ins.ages, genders: ins.genders }
      const peak = Math.max(0, ...ins.hours.map((h) => h.online))
      ch.hours = { state: peak > 0 ? 'ok' : 'no_data', items: ins.hours, best: peak > 0 ? [...ins.hours].sort((x, y) => y.online - x.online).slice(0, 3).map((h) => h.hour).sort((x, y) => x - y) : [] }
      if (ins.daily.length > 1) {
        ch.growth = {
          state: 'ok',
          source: 'provider',
          points: ins.daily,
          net: null,
          gained: ins.daily.reduce((n, d) => n + (d.gained ?? 0), 0),
          lost: ins.daily.reduce((n, d) => n + (d.lost ?? 0), 0),
        }
        const first = ins.daily.find((d) => d.total !== null)
        const last = [...ins.daily].reverse().find((d) => d.total !== null)
        ch.growth.net = first && last && first.total !== null && last.total !== null ? last.total - first.total : (ch.growth.gained ?? 0) - (ch.growth.lost ?? 0)
      }
    } else if (ins === null) {
      ch.demographics.state = 'no_data'
      ch.hours.state = 'no_data'
    }
    if (ch.growth.state !== 'ok') {
      const pts = await followerSeries(workspaceId, a.platform, 30).catch(() => [])
      if (pts.length > 1) {
        ch.growth = {
          state: 'ok',
          source: 'tracked',
          points: pts,
          net: pts[pts.length - 1].total - pts[0].total,
          gained: pts.reduce((n, d) => n + (d.gained ?? 0), 0),
          lost: pts.reduce((n, d) => n + (d.lost ?? 0), 0),
        }
      } else if (pts.length === 1 || typeof a.metrics?.followers === 'number') {
        ch.growth = { state: 'collecting', source: 'tracked', points: pts, net: null, gained: null, lost: null }
      }
    }
    channels.push(ch)
  }
  const value: WorkspaceAudience = { available: true, fetchedAt: new Date().toISOString(), channels }
  if (cache.size >= CACHE_MAX) {
    const first = cache.keys().next().value
    if (first !== undefined) cache.delete(first)
  }
  const sig = await accountsSignature(workspaceId)
  cache.set(workspaceId, { exp: Date.now() + TTL_MS, sig, value })
  void cacheSetJson(`aud:${workspaceId}`, { sig, value }, TTL_MS / 1000)
  return value
}

export async function getWorkspaceAudience(ctx: ApiCtx | null, workspaceId: string, refresh?: boolean): Promise<WorkspaceAudience> {
  requireUserCtx(ctx)
  await requireWorkspaceAccessCtx(ctx, workspaceId, 'analytics')
  return loadWorkspaceAudience(String(workspaceId), !!refresh)
}

export const audienceHandlers: Record<string, Handler> = {
  getWorkspaceAudience: getWorkspaceAudience as unknown as Handler,
}
