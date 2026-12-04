import { prisma } from '@/lib/prisma'

const KIND = 'follower-snap'
const day = (d = new Date()) => d.toISOString().slice(0, 10)

/** Store today's follower count for one channel. One row per channel per day; later calls the same day overwrite. */
export async function recordFollowers(workspaceId: string, platform: string, followers: number | undefined | null) {
  if (typeof followers !== 'number' || !Number.isFinite(followers) || followers < 0) return
  const key = `${workspaceId}:${platform}:${day()}`
  await prisma.oauthKv.upsert({ where: { kind_key: { kind: KIND, key } }, create: { kind: KIND, key, value: String(Math.round(followers)) }, update: { value: String(Math.round(followers)) } })
}

export type SnapPoint = { date: string; total: number; gained: number | null; lost: number | null }

/** Daily follower counts we recorded, last `days` days, with day-over-day gains and losses. */
export async function followerSeries(workspaceId: string, platform: string, days = 30): Promise<SnapPoint[]> {
  const rows = await prisma.oauthKv.findMany({
    where: { kind: KIND, key: { startsWith: `${workspaceId}:${platform}:` } },
    orderBy: { key: 'desc' },
    take: days,
  })
  const pts = rows
    .map((r) => ({ date: r.key.slice(-10), total: Number(r.value) }))
    .filter((r) => /^\d{4}-\d{2}-\d{2}$/.test(r.date) && Number.isFinite(r.total))
    .sort((a, b) => a.date.localeCompare(b.date))
  return pts.map((p, i) => {
    const prev = i > 0 ? pts[i - 1] : null
    const d = prev ? p.total - prev.total : null
    return { ...p, gained: d === null ? null : Math.max(d, 0), lost: d === null ? null : Math.max(-d, 0) }
  })
}
