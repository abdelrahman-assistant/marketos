'use server'

import { requireWorkspaceAccess } from '@/lib/actions/members'

export interface DashboardMetricsData {
  open_tasks: number
  overdue_tasks: number
  completed_tasks: number
  members: number
  content_drafts: number
  content_scheduled: number
  content_published: number
  campaigns: number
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

export interface DashboardData {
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

export async function getWorkspaceDashboardData(workspaceId: string): Promise<DashboardData> {
  const { supabase } = await requireWorkspaceAccess(workspaceId, 'viewer')

  const [{ data: contentRows }, { data: memberRows }, { data: taskRows }] = await Promise.all([
    supabase
      .from('content')
      .select('id, title, status, campaign_id, scheduled_at, updated_at, created_at')
      .eq('workspace_id', workspaceId)
      .is('deleted_at', null),
    supabase
      .from('workspace_members')
      .select('id')
      .eq('workspace_id', workspaceId)
      .not('accepted_at', 'is', null),
    supabase
      .from('tasks')
      .select('id, title, status, due_date')
      .eq('workspace_id', workspaceId)
      .is('deleted_at', null),
  ])

  const content = (contentRows as ContentRow[] | null) || []
  const members = memberRows?.length || 0
  const tasks = (taskRows as TaskCountRow[] | null) || []

  const openTasks = tasks.filter((t) => t.status !== 'done').length
  const completedTasks = tasks.filter((t) => t.status === 'done').length
  const now = new Date().toISOString()
  const overdueTasks = tasks.filter((t) => t.status !== 'done' && t.due_date && t.due_date < now).length

  const drafts = content.filter((c) => c.status === 'draft').length
  const scheduled = content.filter((c) => c.status === 'scheduled').length
  const published = content.filter((c) => c.status === 'published').length
  const campaignIds = new Set(content.map((c) => c.campaign_id).filter(Boolean))
  const contentTotal = content.length

  const upcoming = content
    .filter((c) => c.status === 'scheduled' && c.scheduled_at && c.scheduled_at >= now)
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
    content_scheduled: scheduled,
    content_published: published,
    campaigns: campaignIds.size,
  }

  const contentPercentage =
    contentTotal > 0 ? Math.round((published / contentTotal) * 100) : 0

  const taskPercentage = tasks.length > 0 ? Math.round((completedTasks / tasks.length) * 100) : 0

  const progress: DashboardProgressData = {
    tasks: { total: tasks.length, completed: completedTasks, percentage: taskPercentage },
    content: { total: contentTotal, completed: published, percentage: contentPercentage },
    campaigns: { total: campaignIds.size, completed: 0, percentage: 0 },
  }

  return { metrics, progress, upcoming: [...upcomingTasks, ...upcoming], activity }
}