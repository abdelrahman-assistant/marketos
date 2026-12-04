import { prisma } from '@/lib/prisma'
import type { ApiCtx } from '../context'
import { requireUserCtx, requireWorkspaceAccessCtx } from '../guards'
import type { Handler } from '../rpc'

export interface MonthlyReport {
  workspace: { id: string; name: string; logo_url: string | null; color: string }
  month: string
  generated_at: string
  quota: number | null
  totals: { planned: number; scheduled: number; published: number; drafts: number; in_review: number; approved: number }
  publishing: { succeeded: number; failed: number; success_rate: number | null }
  client_approvals: { approved: number; changes_requested: number; auto: number }
  tasks: { done: number; open: number }
  platforms: Array<{ platform: string; count: number }>
  published: Array<{ title: string; platform: string; at: string }>
  upcoming: Array<{ title: string; platform: string; at: string }>
  /** Live channel numbers at the time the report is opened (the provider keeps no monthly history). Null when no channel is connected. */
  results: { totals: { followers: number; views: number; reach: number; likes: number; comments: number; shares: number; saves: number }; accounts: Array<{ platform: string; handle: string | null; followers: number | null; views: number | null; likes: number | null; growth: number | null; bestHours: number[] }>; topPosts: Array<{ title: string; platform: string; views: number; likes: number; comments: number }>; asOf: string } | null
  /** Average of the 3 months before this one; null when there is no history. */
  baseline: { months_with_data: number; avg_planned: number | null; avg_published: number | null; planned_delta_pct: number | null; published_delta_pct: number | null }
}

export async function getMonthlyReport(ctx: ApiCtx | null, workspaceId: string, monthArg?: string): Promise<MonthlyReport> {
  requireUserCtx(ctx)
  await requireWorkspaceAccessCtx(ctx, workspaceId)
  const now = new Date()
  const month = monthArg && /^\d{4}-(0[1-9]|1[0-2])$/.test(monthArg) ? monthArg : now.toISOString().slice(0, 7)
  const [y, m] = month.split('-').map(Number)
  const start = new Date(Date.UTC(y, m - 1, 1))
  const end = new Date(Date.UTC(y, m, 1))
  const ws = await prisma.workspace.findFirst({ where: { id: workspaceId, deletedAt: null } })
  if (!ws) throw new Error('Workspace not found')
  const settings = (ws.settings ?? {}) as Record<string, unknown>

  const inMonth = [{ scheduledAt: { gte: start, lt: end } }, { plannedAt: { gte: start, lt: end } }, { publishedAt: { gte: start, lt: end } }]
  const [items, jobs, approvals, doneTasks, openTasks] = await Promise.all([
    prisma.content.findMany({ where: { workspaceId, deletedAt: null, status: { not: 'failed' }, OR: inMonth }, select: { title: true, caption: true, platform: true, status: true, scheduledAt: true, plannedAt: true, publishedAt: true }, orderBy: { updatedAt: 'desc' }, take: 500 }),
    prisma.publishJob.groupBy({ by: ['status'], where: { workspaceId, scheduledFor: { gte: start, lt: end } }, _count: { _all: true } }),
    prisma.contentApproval.findMany({ where: { content: { workspaceId }, createdAt: { gte: start, lt: end } }, select: { decision: true, source: true } }),
    prisma.task.count({ where: { workspaceId, deletedAt: null, status: 'done', updatedAt: { gte: start, lt: end } } }),
    prisma.task.count({ where: { workspaceId, deletedAt: null, status: { not: 'done' } } }),
  ])
  const prevStart = new Date(Date.UTC(y, m - 4, 1))
  const prev = await prisma.content.findMany({
    where: { workspaceId, deletedAt: null, status: { not: 'failed' }, OR: [{ scheduledAt: { gte: prevStart, lt: start } }, { plannedAt: { gte: prevStart, lt: start } }, { publishedAt: { gte: prevStart, lt: start } }] },
    select: { status: true, scheduledAt: true, plannedAt: true, publishedAt: true },
  })
  const perMonth = new Map<string, { planned: number; published: number }>()
  for (const r of prev) {
    const d = (r.publishedAt ?? r.scheduledAt ?? r.plannedAt)!
    const k = d.toISOString().slice(0, 7)
    const e = perMonth.get(k) ?? { planned: 0, published: 0 }
    e.planned++
    if (r.status === 'published') e.published++
    perMonth.set(k, e)
  }
  const n = perMonth.size
  const avgP = n ? Math.round((10 * [...perMonth.values()].reduce((a, v) => a + v.planned, 0)) / n) / 10 : null
  const avgU = n ? Math.round((10 * [...perMonth.values()].reduce((a, v) => a + v.published, 0)) / n) / 10 : null
  const delta = (cur: number, base: number | null) => (base && base > 0 ? Math.round(((cur - base) / base) * 100) : null)
  const at = (r: (typeof items)[number]) => (r.publishedAt ?? r.scheduledAt ?? r.plannedAt)!
  const label = (r: (typeof items)[number]) => (r.title || r.caption || '').replace(/\s+/g, ' ').slice(0, 90)
  const jc = (s: string) => jobs.find((j) => j.status === s)?._count._all ?? 0
  const ok = jc('published') + jc('succeeded') + jc('done')
  const bad = jc('failed')
  const byPlatform = new Map<string, number>()
  for (const r of items) byPlatform.set(r.platform, (byPlatform.get(r.platform) ?? 0) + 1)
  const q = typeof settings.monthlyPostQuota === 'number' ? settings.monthlyPostQuota : null
  const count = (s: string) => items.filter((r) => r.status === s).length
  const live = await (await import('./analytics')).loadWorkspaceAnalytics(workspaceId).catch(() => null)
  const aud = await (await import('./audience')).loadWorkspaceAudience(workspaceId).catch(() => null)
  const audOf = (pf: string) => aud?.channels.find((c) => c.platform === pf)
  const results: MonthlyReport['results'] =
    live && live.available
      ? {
          totals: live.totals,
          accounts: live.accounts.filter((a) => a.metrics).map((a) => ({ platform: a.platform, handle: a.handle, followers: a.metrics?.followers ?? null, views: a.metrics?.views ?? null, likes: a.metrics?.likes ?? null, growth: audOf(a.platform)?.growth.state === 'ok' ? (audOf(a.platform)?.growth.net ?? null) : null, bestHours: audOf(a.platform)?.hours.best ?? [] })),
          topPosts: live.posts.filter((p) => p.metrics).sort((a, b) => (b.metrics?.views ?? 0) - (a.metrics?.views ?? 0)).slice(0, 5).map((p) => ({ title: p.title, platform: p.platform, views: p.metrics?.views ?? 0, likes: p.metrics?.likes ?? 0, comments: p.metrics?.comments ?? 0 })),
          asOf: live.fetchedAt,
        }
      : null
  return {
    results,
    workspace: { id: ws.id, name: ws.name, logo_url: ws.logoUrl, color: /^#[0-9a-fA-F]{6}$/.test(ws.themeColor ?? '') ? ws.themeColor! : '#0b63ce' },
    month,
    generated_at: now.toISOString(),
    quota: q,
    totals: { planned: items.length, scheduled: count('scheduled'), published: count('published'), drafts: count('draft'), in_review: count('in_review'), approved: count('approved') + count('ready') },
    publishing: { succeeded: ok, failed: bad, success_rate: ok + bad > 0 ? Math.round((ok / (ok + bad)) * 100) : null },
    client_approvals: { approved: approvals.filter((a) => a.decision === 'approved' && a.source === 'client').length, changes_requested: approvals.filter((a) => a.decision === 'changes_requested').length, auto: approvals.filter((a) => a.source === 'auto').length },
    tasks: { done: doneTasks, open: openTasks },
    platforms: [...byPlatform.entries()].map(([platform, c]) => ({ platform, count: c })).sort((a, b) => b.count - a.count),
    published: items.filter((r) => r.status === 'published').map((r) => ({ title: label(r), platform: r.platform, at: at(r).toISOString() })).sort((a, b) => a.at.localeCompare(b.at)).slice(0, 25),
    baseline: { months_with_data: n, avg_planned: avgP, avg_published: avgU, planned_delta_pct: delta(items.length, avgP), published_delta_pct: delta(items.filter((r) => r.status === 'published').length, avgU) },
    upcoming: items.filter((r) => r.status === 'scheduled' && at(r) >= now).map((r) => ({ title: label(r), platform: r.platform, at: at(r).toISOString() })).sort((a, b) => a.at.localeCompare(b.at)).slice(0, 15),
  }
}

export const reportsHandlers: Record<string, Handler> = {
  getMonthlyReport: getMonthlyReport as unknown as Handler,
}
