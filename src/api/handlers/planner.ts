import { prisma } from '@/lib/prisma'
import type { ApiCtx } from '../context'
import { assertWorkspaceWritable, requireUserCtx, requireWorkspaceAccessCtx } from '../guards'
import type { Handler } from '../rpc'

export interface PlannerClient {
  id: string
  name: string
  logo_url: string | null
  can_edit: boolean
  quota: number | null
  planned: number
  scheduled: number
  published: number
  drafts: number
  expected_by_today: number | null
  /** ok | behind | empty_week | no_quota | met */
  alerts: Array<'behind' | 'empty_week' | 'gap' | 'no_quota' | 'met'>
  gaps: Array<{ from: string; to: string; days: number }>
  next_post_at: string | null
}

export interface PlannerOverview {
  month: string
  is_current_month: boolean
  clients: PlannerClient[]
  totals: { clients: number; quota: number; planned: number; with_alerts: number }
}

const DAY = 86400_000

function monthRange(month: string) {
  const m = /^(\d{4})-(\d{2})$/.exec(month)
  if (!m) throw new Error('Invalid month')
  const y = Number(m[1])
  const mo = Number(m[2]) - 1
  if (mo < 0 || mo > 11) throw new Error('Invalid month')
  return { start: new Date(Date.UTC(y, mo, 1)), end: new Date(Date.UTC(y, mo + 1, 1)), days: new Date(Date.UTC(y, mo + 1, 0)).getUTCDate() }
}
const ymd = (d: Date) => d.toISOString().slice(0, 10)

export async function getPlannerOverview(ctx: ApiCtx | null, monthArg?: string): Promise<PlannerOverview> {
  const { user } = requireUserCtx(ctx)
  const now = new Date()
  const month = monthArg || ymd(now).slice(0, 7)
  const { start, end, days } = monthRange(month)
  const isCurrent = ymd(now).slice(0, 7) === month

  const owned = await prisma.workspace.findMany({ where: { ownerId: user.id, deletedAt: null, archivedAt: null, suspendedAt: null }, orderBy: { name: 'asc' } })
  const memberRows = await prisma.workspaceMember.findMany({ where: { userId: user.id, acceptedAt: { not: null } }, select: { workspaceId: true, role: true } })
  const ownedIds = new Set(owned.map((w) => w.id))
  const extra = memberRows.filter((m) => !ownedIds.has(m.workspaceId))
  const memberWs = extra.length
    ? await prisma.workspace.findMany({ where: { id: { in: extra.map((m) => m.workspaceId) }, deletedAt: null, archivedAt: null, suspendedAt: null }, orderBy: { name: 'asc' } })
    : []
  const roleOf = new Map(extra.map((m) => [m.workspaceId, String(m.role)]))
  const all = [...owned.map((w) => ({ w, edit: true })), ...memberWs.map((w) => ({ w, edit: ['admin', 'manager'].includes(roleOf.get(w.id) ?? '') }))]
  const ids = all.map((x) => x.w.id)

  const rows = ids.length
    ? await prisma.content.findMany({
        where: {
          workspaceId: { in: ids },
          deletedAt: null,
          status: { not: 'failed' },
          OR: [
            { scheduledAt: { gte: start, lt: end } },
            { plannedAt: { gte: start, lt: end } },
            { publishedAt: { gte: start, lt: end } },
          ],
        },
        select: { workspaceId: true, status: true, scheduledAt: true, plannedAt: true, publishedAt: true },
      })
    : []
  // Next upcoming post per workspace (any month).
  const upcoming = ids.length
    ? await prisma.content.groupBy({ by: ['workspaceId'], where: { workspaceId: { in: ids }, deletedAt: null, status: { in: ['scheduled', 'approved', 'ready'] }, scheduledAt: { gte: now } }, _min: { scheduledAt: true } })
    : []
  const nextOf = new Map(upcoming.map((u) => [u.workspaceId, u._min.scheduledAt]))

  const todayIdx = isCurrent ? now.getUTCDate() : month < ymd(now).slice(0, 7) ? days + 1 : 0

  const clients: PlannerClient[] = all.map(({ w, edit }) => {
    const mine = rows.filter((r) => r.workspaceId === w.id)
    const settings = (w.settings ?? {}) as Record<string, unknown>
    const q = typeof settings.monthlyPostQuota === 'number' && settings.monthlyPostQuota > 0 ? Math.floor(settings.monthlyPostQuota) : null
    const dayOf = (r: (typeof mine)[number]) => (r.publishedAt ?? r.scheduledAt ?? r.plannedAt)!
    const busyDays = new Set<number>()
    for (const r of mine) {
      const d = dayOf(r)
      if (d >= start && d < end) busyDays.add(d.getUTCDate())
    }
    // Gaps: runs of >= 3 empty days from today (or month start for a past month) to month end.
    const gaps: PlannerClient['gaps'] = []
    if (todayIdx <= days) {
      let runStart = -1
      for (let d = Math.max(1, todayIdx); d <= days + 1; d++) {
        const empty = d <= days && !busyDays.has(d)
        if (empty && runStart < 0) runStart = d
        if (!empty && runStart >= 0) {
          const len = d - runStart
          if (len >= 3) gaps.push({ from: ymd(new Date(start.getTime() + (runStart - 1) * DAY)), to: ymd(new Date(start.getTime() + (d - 2) * DAY)), days: len })
          runStart = -1
        }
      }
    }
    const planned = mine.length
    const expected = q && isCurrent ? Math.ceil((q * Math.max(0, now.getUTCDate() - 1)) / days) : null
    const alerts: PlannerClient['alerts'] = []
    if (q === null) alerts.push('no_quota')
    else if (planned >= q) alerts.push('met')
    else if (expected !== null && planned < expected) alerts.push('behind')
    if (isCurrent) {
      const weekEnd = now.getTime() + 7 * DAY
      const nextWeek = mine.some((r) => { const t = dayOf(r).getTime(); return t >= now.getTime() - DAY && t <= weekEnd })
      if (!nextWeek) alerts.push('empty_week')
    }
    if (gaps.length && isCurrent) alerts.push('gap')
    return {
      id: w.id,
      name: w.name,
      logo_url: w.logoUrl,
      can_edit: edit,
      quota: q,
      planned,
      scheduled: mine.filter((r) => r.status === 'scheduled').length,
      published: mine.filter((r) => r.status === 'published').length,
      drafts: mine.filter((r) => r.status === 'draft').length,
      expected_by_today: expected,
      alerts,
      gaps: gaps.slice(0, 3),
      next_post_at: nextOf.get(w.id)?.toISOString() ?? null,
    }
  })
  const actionable = (c: PlannerClient) => c.alerts.some((a) => a === 'behind' || a === 'empty_week' || a === 'gap')
  return {
    month,
    is_current_month: isCurrent,
    clients,
    totals: { clients: clients.length, quota: clients.reduce((a, c) => a + (c.quota ?? 0), 0), planned: clients.reduce((a, c) => a + c.planned, 0), with_alerts: clients.filter(actionable).length },
  }
}

export async function setMonthlyQuota(ctx: ApiCtx | null, workspaceId: string, quota: number | null): Promise<{ quota: number | null }> {
  requireUserCtx(ctx)
  const { permissions } = await requireWorkspaceAccessCtx(ctx, workspaceId)
  if (!permissions.includes('publish')) throw new Error('Forbidden')
  await assertWorkspaceWritable(ctx, workspaceId)
  if (quota !== null && (!Number.isInteger(quota) || quota < 1 || quota > 1000)) throw new Error('Quota must be a whole number between 1 and 1000')
  const ws = await prisma.workspace.findUnique({ where: { id: workspaceId }, select: { settings: true } })
  if (!ws) throw new Error('Workspace not found')
  const settings = { ...((ws.settings ?? {}) as Record<string, unknown>) }
  if (quota === null) delete settings.monthlyPostQuota
  else settings.monthlyPostQuota = quota
  await prisma.workspace.update({ where: { id: workspaceId }, data: { settings: settings as never } })
  return { quota }
}

export const plannerHandlers: Record<string, Handler> = {
  getPlannerOverview: getPlannerOverview as unknown as Handler,
  setMonthlyQuota: setMonthlyQuota as unknown as Handler,
}
