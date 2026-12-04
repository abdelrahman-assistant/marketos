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
  getPublishSlots: getPublishSlots as unknown as Handler,
  setPublishSlots: setPublishSlots as unknown as Handler,
}
