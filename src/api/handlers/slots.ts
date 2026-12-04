import { prisma } from '@/lib/prisma'
import type { ApiCtx } from '../context'
import { assertWorkspaceWritable, requireUserCtx, requireWorkspaceAccessCtx } from '../guards'
import type { Handler } from '../rpc'

export interface PublishSlot {
  /** 0 = Sunday ... 6 = Saturday, like Date#getDay. */
  day: number
  /** 24h wall clock, HH:MM, in the time zone of whoever schedules. */
  time: string
}

const MAX_SLOTS = 21

function clean(input: unknown): PublishSlot[] {
  if (!Array.isArray(input)) throw new Error('Slots must be a list')
  const seen = new Set<string>()
  const out: PublishSlot[] = []
  for (const raw of input) {
    const day = Number((raw as PublishSlot)?.day)
    const time = String((raw as PublishSlot)?.time ?? '')
    if (!Number.isInteger(day) || day < 0 || day > 6) throw new Error('Pick a valid day')
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) throw new Error('Use a time like 09:30')
    const k = `${day}-${time}`
    if (seen.has(k)) continue
    seen.add(k)
    out.push({ day, time })
  }
  if (out.length > MAX_SLOTS) throw new Error(`At most ${MAX_SLOTS} slots`)
  return out.sort((a, b) => a.day - b.day || a.time.localeCompare(b.time))
}

/** Slots plus the times already taken by planned or scheduled posts, so a picker can skip them. */
export async function getPublishSlots(ctx: ApiCtx | null, workspaceId: string) {
  requireUserCtx(ctx)
  await requireWorkspaceAccessCtx(ctx, workspaceId, 'any')
  const ws = String(workspaceId)
  const row = await prisma.workspace.findUnique({ where: { id: ws }, select: { settings: true } })
  const settings = (row?.settings ?? {}) as { publishSlots?: unknown }
  let slots: PublishSlot[] = []
  try {
    slots = clean(settings.publishSlots ?? [])
  } catch {
    slots = []
  }
  const now = new Date()
  const until = new Date(now.getTime() + 60 * 24 * 3600 * 1000)
  const items = await prisma.content.findMany({
    where: { workspaceId: ws, deletedAt: null, status: { notIn: ['published', 'failed'] }, OR: [{ plannedAt: { gte: now, lt: until } }, { scheduledAt: { gte: now, lt: until } }] },
    select: { plannedAt: true, scheduledAt: true },
    take: 500,
  })
  const taken = items.map((i) => (i.scheduledAt ?? i.plannedAt)!.toISOString())
  return { slots, taken }
}

export async function setPublishSlots(ctx: ApiCtx | null, workspaceId: string, slots: PublishSlot[]) {
  requireUserCtx(ctx)
  const { permissions } = await requireWorkspaceAccessCtx(ctx, workspaceId, 'any')
  if (!permissions.includes('publish')) throw new Error('Forbidden')
  await assertWorkspaceWritable(ctx, workspaceId)
  const ws = String(workspaceId)
  const next = clean(slots)
  const row = await prisma.workspace.findUnique({ where: { id: ws }, select: { settings: true } })
  if (!row) throw new Error('Workspace not found')
  const settings = { ...((row.settings ?? {}) as Record<string, unknown>) }
  if (next.length) settings.publishSlots = next
  else delete settings.publishSlots
  await prisma.workspace.update({ where: { id: ws }, data: { settings: settings as never } })
  return { slots: next }
}

export const slotsHandlers: Record<string, Handler> = {
  getBestTimes: getBestTimes as unknown as Handler,
  getPublishSlots: getPublishSlots as unknown as Handler,
  setPublishSlots: setPublishSlots as unknown as Handler,
}

const btCache = new Map<string, { exp: number; value: unknown }>()

/** Best hours to post for each connected channel (from the provider), in the viewer's time zone. */
export async function getBestTimes(ctx: ApiCtx | null, workspaceId: string, timezone: string) {
  requireUserCtx(ctx)
  await requireWorkspaceAccessCtx(ctx, workspaceId, 'any')
  const ws = String(workspaceId)
  let tz = 'UTC'
  try {
    new Intl.DateTimeFormat('en', { timeZone: String(timezone) })
    tz = String(timezone)
  } catch {
    tz = 'UTC'
  }
  const key = `${ws}:${tz}`
  const hit = btCache.get(key)
  if (hit && hit.exp > Date.now()) return hit.value as { channels: Array<{ platform: string; source: string; confidence: string | null; hours: number[] }> }
  const up = await import('@/lib/publishing/uploadpost')
  const conn = await import('@/lib/publishing/uploadpost-connect')
  const creds = await up.uploadPostCreds()
  if (!creds) return { channels: [] }
  const cfg = { apiKey: creds.apiKey, user: conn.profileNameForWorkspace(ws), platform: 'instagram' }
  const accs = await prisma.socialAccount.findMany({ where: { workspaceId: ws, status: 'active', externalId: { startsWith: 'ws_' } }, select: { network: true } })
  const platforms = [...new Set(accs.map((a) => up.platformFromNetwork(a.network)).filter((p): p is string => !!p))]
  const channels: Array<{ platform: string; source: string; confidence: string | null; hours: number[] }> = []
  for (const platform of platforms) {
    try {
      const r = await up.bestTimes(cfg, platform, tz, 4)
      channels.push({ platform, source: r.source, confidence: r.confidence, hours: r.hours.map((h) => h.hour) })
    } catch {
      /* a channel without data is simply left out */
    }
  }
  const value = { channels }
  if (btCache.size > 200) btCache.clear()
  btCache.set(key, { exp: Date.now() + 60 * 60 * 1000, value })
  return value
}
