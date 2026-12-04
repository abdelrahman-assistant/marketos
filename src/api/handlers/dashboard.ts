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

  const [workspace, contentRows, memberCount, taskRows, ideasOpen] = await Promise.all([
    prisma.workspace.findUnique({
      where: { id: workspaceId },
      select: { name: true, logoUrl: true, themeColor: true, suspendedAt: true, suspendedByAdmin: true, archivedAt: true },
    }),
    prisma.content.findMany({
      where: { workspaceId, deletedAt: null },
      select: { id: true, title: true, status: true, campaignId: true, scheduledAt: true, updatedAt: true, createdAt: true },
    }),
    prisma.workspaceMember.count({ where: { workspaceId, acceptedAt: { not: null } } }),
    prisma.task.findMany({
      where: { workspaceId, deletedAt: null },
      select: { id: true, title: true, status: true, dueDate: true },
    }),
    prisma.idea.count({ where: { workspaceId, deletedAt: null, status: { not: 'done' } } }),
  ])

  const since = new Date(Date.now() - 180 * 24 * 3600 * 1000)
  const [jobsPub, ideaRows, memberRows] = await Promise.all([
    prisma.publishJob.findMany({ where: { workspaceId, status: 'published', publishedAt: { gte: since } }, select: { publishedAt: true }, take: 3000 }),
    prisma.idea.findMany({ where: { workspaceId, deletedAt: null, createdAt: { gte: since } }, select: { createdAt: true }, take: 3000 }),
    prisma.workspaceMember.findMany({ where: { workspaceId, acceptedAt: { gte: since } }, select: { acceptedAt: true }, take: 500 }),
  ])
  const iso = (d: Date | null) => (d ? d.toISOString() : null)
  const events: DashboardEvents = {
    posts: contentRows.filter((c) => c.createdAt >= since).map((c) => c.createdAt.toISOString()),
    published: jobsPub.map((j) => iso(j.publishedAt)).filter((x): x is string => !!x),
    ideas: ideaRows.map((i) => i.createdAt.toISOString()),
    members: memberRows.map((m) => iso(m.acceptedAt)).filter((x): x is string => !!x),
  }

  const content: ContentRow[] = contentRows.map((c) => ({
    id: c.id,
    title: c.title,
    status: c.status,
    campaign_id: c.campaignId,
    scheduled_at: c.scheduledAt ? c.scheduledAt.toISOString() : null,
    updated_at: c.updatedAt.toISOString(),
    created_at: c.createdAt.toISOString(),
  }))

  const tasks: TaskCountRow[] = taskRows.map((t) => ({
    id: t.id,
    title: t.title,
    status: t.status,
    due_date: t.dueDate ? t.dueDate.toISOString() : null,
  }))

  const members = memberCount
  const now = new Date().toISOString()
  const overdueTasks = tasks.filter((t) => t.status !== 'done' && t.due_date && t.due_date < now).length
  const openTasks = tasks.filter((t) => t.status !== 'done').length
  const completedTasks = tasks.filter((t) => t.status === 'done').length

  const drafts = content.filter((c) => c.status === 'draft').length
  const inReview = content.filter((c) => c.status === 'in_review').length
  const ready = content.filter((c) => c.status === 'ready').length
  const campaignIds = new Set(content.map((c) => c.campaign_id).filter(Boolean))
  const contentTotal = content.length

  const upcoming = content
    .filter((c) => c.status === 'approved' && c.scheduled_at && c.scheduled_at >= now)
    .sort((a, b) => (a.scheduled_at || now).localeCompare(b.scheduled_at || now))
    .slice(0, 5)
    .map((c) => ({
      id: c.id,
      title: c.title,
      type: 'content',
      due_date: c.scheduled_at as string,
    }))

  const upcomingTasks = tasks
    .filter((t) => t.status !== 'done' && t.due_date && t.due_date >= now)
    .sort((a, b) => (a.due_date || now).localeCompare(b.due_date || now))
    .slice(0, 3)
    .map((t) => ({
      id: t.id,
      title: t.title,
      type: 'task',
      due_date: t.due_date as string,
    }))

  const activity = content
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
    .slice(0, 8)
    .map((c) => ({
      id: c.id,
      type: c.status,
      title: c.title,
      timestamp: c.updated_at,
    }))

  const metrics: DashboardMetricsData = {
    open_tasks: openTasks,
    overdue_tasks: overdueTasks,
    completed_tasks: completedTasks,
    members,
    content_drafts: drafts,
    content_in_review: inReview,
    content_ready: ready,
    campaigns: campaignIds.size,
    posts_total: content.length,
    posts_scheduled: content.filter((c) => c.status === 'scheduled').length,
    posts_published: content.filter((c) => c.status === 'published').length,
    ideas_open: ideasOpen,
  }

  const contentPercentage =
    contentTotal > 0 ? Math.round((ready / contentTotal) * 100) : 0

  const taskPercentage = tasks.length > 0 ? Math.round((completedTasks / tasks.length) * 100) : 0

  const progress: DashboardProgressData = {
    tasks: { total: tasks.length, completed: completedTasks, percentage: taskPercentage },
    content: { total: contentTotal, completed: ready, percentage: contentPercentage },
    campaigns: { total: campaignIds.size, completed: 0, percentage: 0 },
  }

  return { events, workspaceName: workspace?.name, workspaceLogoUrl: workspace?.logoUrl ?? null, workspaceColor: workspace?.themeColor ?? null, workspaceStatus: workspace?.suspendedByAdmin ? 'suspended' : workspace?.archivedAt ? 'archived' : workspace?.suspendedAt ? 'paused' : 'active', metrics, progress, upcoming: [...upcomingTasks, ...upcoming], activity }
}

export const dashboardHandlers: Record<string, Handler> = {
  getWorkspaceDashboardData: (ctx, id) => getWorkspaceDashboardData(ctx, id as string),
}
