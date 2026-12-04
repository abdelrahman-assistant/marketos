import { prisma } from '@/lib/prisma'
import type { ApiCtx } from '../context'
import { requireWorkspaceAccessCtx } from '../guards'
import type { Handler } from '../rpc'

export interface DashboardMetricsData {
  open_tasks: number
  overdue_tasks: number
  completed_tasks: number
  members: number
  content_drafts: number
  content_in_review: number
  content_ready: number
  campaigns: number
  posts_total: number
  posts_scheduled: number
  posts_published: number
  ideas_open: number
}

export interface DashboardProgressData {
  tasks: { total: number; completed: number; percentage: number }
  content: { total: number; completed: number; percentage: number }
  campaigns: { total: number; completed: number; percentage: number }
}

export interface DashboardUpcomingItem {
  id: string
  title: string
  type: string
  due_date: string
}

export interface DashboardActivityItem {
  id: string
  type: string
  title: string
  timestamp: string
}

/** Timestamps of things that happened in the last 180 days, so the page can draw daily lines for any date range. */
export interface DashboardEvents {
  posts: string[]
  published: string[]
  ideas: string[]
  members: string[]
}

export interface DashboardData {
  events: DashboardEvents
  workspaceName?: string
  workspaceLogoUrl?: string | null
  workspaceColor?: string | null
  workspaceStatus?: 'active' | 'paused' | 'suspended' | 'archived'
  metrics: DashboardMetricsData
  progress: DashboardProgressData
  upcoming: DashboardUpcomingItem[]
  activity: DashboardActivityItem[]
}

interface ContentRow {
  id: string
  title: string
  status: string
  campaign_id: string | null
  scheduled_at: string | null
  updated_at: string
  created_at: string
}

interface TaskCountRow {
  id: string
  title: string
  status: string
  due_date: string | null
}

async function getWorkspaceDashboardData(ctx: ApiCtx | null, workspaceId: string): Promise<DashboardData> {
  await requireWorkspaceAccessCtx(ctx, workspaceId, 'viewer')

  const base = { workspaceId, deletedAt: null }
  const since = new Date(Date.now() - 180 * 24 * 3600 * 1000)
  const nowDate = new Date()

  // Counts come from grouped queries; only the handful of rows the page actually
  // renders (next up, latest activity) are fetched in full. Loading every content
  // and task row to count them did not scale with a busy workspace.
  const [workspace, contentByStatus, campaignRows, tasksByStatus, ideasOpen, memberCount] = await Promise.all([
    prisma.workspace.findUnique({
      where: { id: workspaceId },
      select: { name: true, logoUrl: true, themeColor: true, suspendedAt: true, suspendedByAdmin: true, archivedAt: true },
    }),
    prisma.content.groupBy({ by: ['status'], where: base, _count: { _all: true } }),
    prisma.content.findMany({ where: { ...base, campaignId: { not: null } }, select: { campaignId: true }, distinct: ['campaignId'], take: 500 }),
    prisma.task.groupBy({ by: ['status'], where: base, _count: { _all: true } }),
    prisma.idea.count({ where: { workspaceId, deletedAt: null, status: { not: 'done' } } }),
    prisma.workspaceMember.count({ where: { workspaceId, acceptedAt: { not: null } } }),
  ])

  const [overdueTasks, upcomingTaskRows, upcomingContentRows, activityRows] = await Promise.all([
    prisma.task.count({ where: { ...base, status: { not: 'done' }, dueDate: { lt: nowDate } } }),
    prisma.task.findMany({
      where: { ...base, status: { not: 'done' }, dueDate: { gte: nowDate } },
      orderBy: { dueDate: 'asc' },
      take: 3,
      select: { id: true, title: true, dueDate: true },
    }),
    prisma.content.findMany({
      where: { ...base, status: 'approved', scheduledAt: { gte: nowDate } },
      orderBy: { scheduledAt: 'asc' },
      take: 5,
      select: { id: true, title: true, scheduledAt: true },
    }),
    prisma.content.findMany({
      where: base,
      orderBy: { updatedAt: 'desc' },
      take: 8,
      select: { id: true, title: true, status: true, updatedAt: true },
    }),
  ])

  const [jobsPub, ideaRows, memberRows, createdRows] = await Promise.all([
    prisma.publishJob.findMany({ where: { workspaceId, status: 'published', publishedAt: { gte: since } }, select: { publishedAt: true }, take: 3000 }),
    prisma.idea.findMany({ where: { workspaceId, deletedAt: null, createdAt: { gte: since } }, select: { createdAt: true }, take: 3000 }),
    prisma.workspaceMember.findMany({ where: { workspaceId, acceptedAt: { gte: since } }, select: { acceptedAt: true }, take: 500 }),
    prisma.content.findMany({ where: { ...base, createdAt: { gte: since } }, select: { createdAt: true }, take: 3000 }),
  ])

  const iso = (d: Date | null) => (d ? d.toISOString() : null)
  const events: DashboardEvents = {
    posts: createdRows.map((c) => c.createdAt.toISOString()),
    published: jobsPub.map((j) => iso(j.publishedAt)).filter((x): x is string => !!x),
    ideas: ideaRows.map((i) => i.createdAt.toISOString()),
    members: memberRows.map((m) => iso(m.acceptedAt)).filter((x): x is string => !!x),
  }

  const statusCount = (rows: { status: string; _count: { _all: number } }[], status: string) =>
    rows.find((r) => r.status === status)?._count._all ?? 0
  const totalOf = (rows: { _count: { _all: number } }[]) => rows.reduce((n, r) => n + r._count._all, 0)

  const contentTotal = totalOf(contentByStatus)
  const drafts = statusCount(contentByStatus, 'draft')
  const inReview = statusCount(contentByStatus, 'in_review')
  const ready = statusCount(contentByStatus, 'ready')
  const campaignCount = campaignRows.length

  const taskTotal = totalOf(tasksByStatus)
  const completedTasks = statusCount(tasksByStatus, 'done')
  const openTasks = taskTotal - completedTasks

  const upcoming: DashboardUpcomingItem[] = upcomingContentRows.map((c) => ({
    id: c.id,
    title: c.title,
    type: 'content',
    due_date: c.scheduledAt ? c.scheduledAt.toISOString() : '',
  }))
  const upcomingTasks: DashboardUpcomingItem[] = upcomingTaskRows.map((t) => ({
    id: t.id,
    title: t.title,
    type: 'task',
    due_date: t.dueDate ? t.dueDate.toISOString() : '',
  }))
  const activity: DashboardActivityItem[] = activityRows.map((c) => ({
    id: c.id,
    type: c.status,
    title: c.title,
    timestamp: c.updatedAt.toISOString(),
  }))

  const metrics: DashboardMetricsData = {
    open_tasks: openTasks,
    overdue_tasks: overdueTasks,
    completed_tasks: completedTasks,
    members: memberCount,
    content_drafts: drafts,
    content_in_review: inReview,
    content_ready: ready,
    campaigns: campaignCount,
    posts_total: contentTotal,
    posts_scheduled: statusCount(contentByStatus, 'scheduled'),
    posts_published: statusCount(contentByStatus, 'published'),
    ideas_open: ideasOpen,
  }

  const contentPercentage = contentTotal > 0 ? Math.round((ready / contentTotal) * 100) : 0
  const taskPercentage = taskTotal > 0 ? Math.round((completedTasks / taskTotal) * 100) : 0

  const progress: DashboardProgressData = {
    tasks: { total: taskTotal, completed: completedTasks, percentage: taskPercentage },
    content: { total: contentTotal, completed: ready, percentage: contentPercentage },
    campaigns: { total: campaignCount, completed: 0, percentage: 0 },
  }

  return {
    events,
    workspaceName: workspace?.name,
    workspaceLogoUrl: workspace?.logoUrl ?? null,
    workspaceColor: workspace?.themeColor ?? null,
    workspaceStatus: workspace?.suspendedByAdmin ? 'suspended' : workspace?.archivedAt ? 'archived' : workspace?.suspendedAt ? 'paused' : 'active',
    metrics,
    progress,
    upcoming: [...upcomingTasks, ...upcoming],
    activity,
  }
}

export const dashboardHandlers: Record<string, Handler> = {
  getWorkspaceDashboardData: (ctx, id) => getWorkspaceDashboardData(ctx, id as string),
}
