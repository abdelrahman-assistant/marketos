import { prisma } from '@/lib/prisma'
import { mapWorkspace } from '@/lib/mappers'
import { pick } from '@/lib/i18n/pick'
import type { Workspace } from '@/types'
import type { ApiCtx } from '../context'
import { requireUserCtx, requireWorkspaceAccessCtx } from '../guards'
import type { Handler } from '../rpc'
import { checkWorkspaceCreationLimit } from './billing'
import { createReferral } from './referrals'

export type WorkspaceStatus = 'active' | 'paused' | 'archived'

export interface WorkspaceManagementData {
  id: string
  name: string
  description: string | null
  logo_url: string | null
  theme_color: string | null
  created_at: string
  updated_at: string
  status: WorkspaceStatus
  platform_suspended?: boolean
  is_owner: boolean
  posts_count: number
  members_count: number
  tasks_count: number
  platforms: string[]
  last_activity: string
}

type WorkspaceRow = Workspace & { suspended_at?: string | null; suspended_by_admin?: boolean; archived_at?: string | null }

async function getWorkspaces(ctx: ApiCtx | null) {
  const { user } = requireUserCtx(ctx)

  const owned = await prisma.workspace.findMany({
    where: { ownerId: user.id, deletedAt: null },
    orderBy: { createdAt: 'asc' },
  })

  const memberRows = await prisma.workspaceMember.findMany({
    where: { userId: user.id, acceptedAt: { not: null } },
    select: { workspaceId: true },
  })
  const memberIds = memberRows.map((m) => m.workspaceId)
  const ownedIds = new Set(owned.map((w) => w.id))
  const missingMemberIds = memberIds.filter((id) => !ownedIds.has(id))

  const memberWorkspaces =
    missingMemberIds.length > 0
      ? await prisma.workspace.findMany({
          where: { id: { in: missingMemberIds }, deletedAt: null },
        })
      : []

  return [...owned, ...memberWorkspaces].map(mapWorkspace)
}

async function getWorkspaceManagementData(ctx: ApiCtx | null): Promise<WorkspaceManagementData[]> {
  const { user } = requireUserCtx(ctx)

  const workspaces = (await getWorkspaces(ctx)) as WorkspaceRow[]
  if (workspaces.length === 0) return []

  const ids = workspaces.map((w) => w.id)

  const [contentRows, memberRows, taskRows] = await Promise.all([
    prisma.content.findMany({
      where: { workspaceId: { in: ids }, deletedAt: null },
      select: { workspaceId: true, updatedAt: true, createdAt: true },
    }),
    prisma.workspaceMember.findMany({
      where: { workspaceId: { in: ids }, acceptedAt: { not: null } },
      select: { workspaceId: true },
    }),
    prisma.task.findMany({
      where: { workspaceId: { in: ids }, deletedAt: null, status: { not: 'done' } },
      select: { workspaceId: true },
    }),
  ])

  const byWorkspace = new Map<string, { posts: number; lastActivity: string }>()
  for (const w of workspaces) {
    byWorkspace.set(w.id, { posts: 0, lastActivity: w.updated_at || w.created_at })
  }
  for (const c of contentRows) {
    const entry = byWorkspace.get(c.workspaceId)
    if (!entry) continue
    entry.posts += 1
    const activity = c.updatedAt.toISOString() || c.createdAt.toISOString()
    if (activity > entry.lastActivity) entry.lastActivity = activity
  }

  const membersByWorkspace = new Map<string, number>()
  for (const m of memberRows) {
    membersByWorkspace.set(m.workspaceId, (membersByWorkspace.get(m.workspaceId) || 0) + 1)
  }

  const tasksByWorkspace = new Map<string, number>()
  for (const t of taskRows) {
    tasksByWorkspace.set(t.workspaceId, (tasksByWorkspace.get(t.workspaceId) || 0) + 1)
  }

  return workspaces.map((w) => {
    const stats = byWorkspace.get(w.id)
    return {
      id: w.id,
      name: w.name,
      description: w.description ?? null,
      logo_url: w.logo_url,
      theme_color: w.theme_color ?? null,
      created_at: w.created_at,
      updated_at: w.updated_at,
      status: w.suspended_at ? 'paused' : w.archived_at ? 'archived' : 'active',
      platform_suspended: !!w.suspended_by_admin,
      is_owner: w.owner_id === user.id,
      posts_count: stats?.posts || 0,
      members_count: membersByWorkspace.get(w.id) || 0,
      tasks_count: tasksByWorkspace.get(w.id) || 0,
      platforms: [],
      last_activity: stats?.lastActivity || w.created_at,
    }
  })
}

interface WorkspaceSettingsInput {
  name: string
  description?: string | null
  logo_url?: string | null
  theme_color?: string | null
  status?: WorkspaceStatus
}

async function updateWorkspaceSettings(ctx: ApiCtx | null, id: unknown, rawInput: unknown) {
  const { lang } = requireUserCtx(ctx)
  await requireWorkspaceAccessCtx(ctx, id as string, 'manager')
  const input = rawInput as WorkspaceSettingsInput

  const trimmedName = input.name.trim()
  if (!trimmedName) return { error: pick(lang, 'Workspace name is required', 'اسم مساحة العمل مطلوب') }

  const allowedStatuses: WorkspaceStatus[] = ['active', 'paused', 'archived']
  const status = input.status && allowedStatuses.includes(input.status) ? input.status : undefined

  const themeColor = input.theme_color?.trim() || null
  const validColor = themeColor === null || /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(themeColor)

  const updates: Record<string, unknown> = {
    name: trimmedName,
    description: input.description?.trim() ? input.description.trim() : null,
    logoUrl: input.logo_url ?? null,
    themeColor: validColor ? themeColor : null,
  }

  if (status) {
    const cur = await prisma.workspace.findUnique({ where: { id: id as string }, select: { suspendedByAdmin: true } })
    if (cur?.suspendedByAdmin) return { error: pick(lang, 'This workspace has been suspended by the platform. Contact support.', 'تم إيقاف مساحة العمل هذه من قبل المنصة. تواصل مع الدعم.') }
    updates.suspendedAt = status === 'paused' ? new Date() : null
    updates.archivedAt = status === 'archived' ? new Date() : null
  }

  await prisma.workspace.update({ where: { id: id as string }, data: updates })
  return {}
}

async function changeWorkspaceStatus(ctx: ApiCtx | null, id: unknown, rawStatus: unknown) {
  const { lang } = requireUserCtx(ctx)
  await requireWorkspaceAccessCtx(ctx, id as string, 'admin')
  const status = rawStatus as WorkspaceStatus

  const allowedStatuses: WorkspaceStatus[] = ['active', 'paused', 'archived']
  if (!allowedStatuses.includes(status)) return { error: pick(lang, 'Invalid status', 'حالة غير صالحة') }

  const cur = await prisma.workspace.findUnique({ where: { id: id as string }, select: { suspendedByAdmin: true } })
  if (cur?.suspendedByAdmin) return { error: pick(lang, 'This workspace has been suspended by the platform. Contact support.', 'تم إيقاف مساحة العمل هذه من قبل المنصة. تواصل مع الدعم.') }
  await prisma.workspace.update({
    where: { id: id as string },
    data: {
      suspendedAt: status === 'paused' ? new Date() : null,
      archivedAt: status === 'archived' ? new Date() : null,
    },
  })
  return {}
}

async function archiveWorkspace(ctx: ApiCtx | null, id: unknown) {
  requireUserCtx(ctx)
  await requireWorkspaceAccessCtx(ctx, id as string, 'admin')
  await prisma.workspace.update({ where: { id: id as string }, data: { deletedAt: new Date() } })
  return {}
}

async function createWorkspace(ctx: ApiCtx | null, rawInput: unknown) {
  if (!ctx) return { error: pick('ar', 'You must be logged in', 'يجب تسجيل الدخول') }
  const { user, lang } = ctx
  const input = (rawInput ?? {}) as { name?: string | null; description?: string | null; logo_url?: string | null; theme_color?: string | null }
  const name = input.name
  if (!name || name.trim().length === 0) {
    return { error: pick(lang, 'Workspace name is required', 'اسم مساحة العمل مطلوب') }
  }
  const limitCheck = await checkWorkspaceCreationLimit(ctx)
  if (!limitCheck.allowed) {
    return { error: pick(lang, 'Workspace limit reached', 'تم الوصول إلى الحد الأقصى لمساحات العمل'), code: 'workspace_limit' }
  }
  const workspace = await prisma.workspace.create({
    data: {
      name: name.trim(),
      description: input.description?.trim() || null,
      logoUrl: input.logo_url || null,
      themeColor: input.theme_color || null,
      ownerId: user.id,
      settings: {},
    },
  })
  await prisma.workspaceMember.create({
    data: {
      workspaceId: workspace.id,
      userId: user.id,
      email: user.email ?? null,
      role: 'admin',
      invitedBy: user.id,
      invitedAt: new Date(),
      acceptedAt: new Date(),
    },
  })
  const referredBy = (user.metadata as Record<string, unknown> | null)?.referred_by as string | undefined
  if (referredBy) {
    await createReferral(ctx, referredBy, user.email || undefined)
  }
  return { success: true }
}

async function canAccessWorkspace(ctx: ApiCtx | null, workspaceId: unknown): Promise<boolean> {
  if (!ctx) return false
  const id = workspaceId as string
  const owned = await prisma.workspace.findFirst({ where: { id, ownerId: ctx.user.id, deletedAt: null }, select: { id: true } })
  if (owned) return true
  const member = await prisma.workspaceMember.findFirst({ where: { workspaceId: id, userId: ctx.user.id, acceptedAt: { not: null } }, select: { workspaceId: true } })
  return !!member
}


export interface AgencyOverviewClient {
  id: string
  name: string
  logo_url: string | null
  theme_color: string | null
  status: WorkspaceStatus
  open_tasks: number
  overdue_tasks: number
  in_review: number
  scheduled_week: number
  published_week: number
  drafts: number
}

export interface AgencyOverview {
  totals: {
    clients: number
    open_tasks: number
    overdue_tasks: number
    in_review: number
    scheduled_week: number
    published_week: number
  }
  clients: AgencyOverviewClient[]
  attention: Array<{
    kind: 'overdue_task' | 'in_review'
    id: string
    title: string
    workspace_id: string
    workspace_name: string
    at: string | null
  }>
  upcoming: Array<{
    id: string
    title: string
    workspace_id: string
    workspace_name: string
    at: string
    platform: string
  }>
}

async function getAgencyOverview(ctx: ApiCtx | null): Promise<AgencyOverview> {
  requireUserCtx(ctx)
  const all = (await getWorkspaces(ctx)) as WorkspaceRow[]
  const workspaces = all.filter((w) => !w.archived_at)
  const empty: AgencyOverview = {
    totals: { clients: 0, open_tasks: 0, overdue_tasks: 0, in_review: 0, scheduled_week: 0, published_week: 0 },
    clients: [],
    attention: [],
    upcoming: [],
  }
  if (workspaces.length === 0) return empty

  const ids = workspaces.map((w) => w.id)
  const nameOf = new Map(workspaces.map((w) => [w.id, w.name]))
  const now = new Date()
  const weekAhead = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)
  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)

  const [openTasks, overdueTasks, contentByStatus, scheduledWeek, publishedWeek, overdueList, reviewList, upcomingList] =
    await Promise.all([
      prisma.task.groupBy({
        by: ['workspaceId'],
        where: { workspaceId: { in: ids }, deletedAt: null, status: { not: 'done' } },
        _count: { _all: true },
      }),
      prisma.task.groupBy({
        by: ['workspaceId'],
        where: { workspaceId: { in: ids }, deletedAt: null, status: { not: 'done' }, dueDate: { lt: now } },
        _count: { _all: true },
      }),
      prisma.content.groupBy({
        by: ['workspaceId', 'status'],
        where: { workspaceId: { in: ids }, deletedAt: null },
        _count: { _all: true },
      }),
      prisma.content.groupBy({
        by: ['workspaceId'],
        where: { workspaceId: { in: ids }, deletedAt: null, status: 'scheduled', scheduledAt: { gte: now, lte: weekAhead } },
        _count: { _all: true },
      }),
      prisma.content.groupBy({
        by: ['workspaceId'],
        where: { workspaceId: { in: ids }, deletedAt: null, status: 'published', publishedAt: { gte: weekAgo } },
        _count: { _all: true },
      }),
      prisma.task.findMany({
        where: { workspaceId: { in: ids }, deletedAt: null, status: { not: 'done' }, dueDate: { lt: now } },
        orderBy: { dueDate: 'asc' },
        take: 6,
        select: { id: true, title: true, workspaceId: true, dueDate: true },
      }),
      prisma.content.findMany({
        where: { workspaceId: { in: ids }, deletedAt: null, status: 'in_review' },
        orderBy: { submittedForReviewAt: 'asc' },
        take: 6,
        select: { id: true, title: true, workspaceId: true, submittedForReviewAt: true },
      }),
      prisma.content.findMany({
        where: { workspaceId: { in: ids }, deletedAt: null, status: 'scheduled', scheduledAt: { gte: now } },
        orderBy: { scheduledAt: 'asc' },
        take: 6,
        select: { id: true, title: true, workspaceId: true, scheduledAt: true, platform: true },
      }),
    ])

  const count = (rows: Array<{ workspaceId: string; _count: { _all: number } }>) => {
    const m = new Map<string, number>()
    for (const r of rows) m.set(r.workspaceId, r._count._all)
    return m
  }
  const open = count(openTasks)
  const overdue = count(overdueTasks)
  const sched = count(scheduledWeek)
  const pub = count(publishedWeek)
  const statusCount = (wid: string, status: string) =>
    contentByStatus.find((r) => r.workspaceId === wid && r.status === status)?._count._all ?? 0

  const clients: AgencyOverviewClient[] = workspaces.map((w) => ({
    id: w.id,
    name: w.name,
    logo_url: w.logo_url,
    theme_color: w.theme_color ?? null,
    status: w.suspended_at ? 'paused' : 'active',
    open_tasks: open.get(w.id) ?? 0,
    overdue_tasks: overdue.get(w.id) ?? 0,
    in_review: statusCount(w.id, 'in_review'),
    scheduled_week: sched.get(w.id) ?? 0,
    published_week: pub.get(w.id) ?? 0,
    drafts: statusCount(w.id, 'draft'),
  }))

  const sum = (f: (c: AgencyOverviewClient) => number) => clients.reduce((a, c) => a + f(c), 0)

  const attention: AgencyOverview['attention'] = [
    ...overdueList.map((t) => ({
      kind: 'overdue_task' as const,
      id: t.id,
      title: t.title,
      workspace_id: t.workspaceId,
      workspace_name: nameOf.get(t.workspaceId) ?? '',
      at: t.dueDate ? t.dueDate.toISOString() : null,
    })),
    ...reviewList.map((c) => ({
      kind: 'in_review' as const,
      id: c.id,
      title: c.title,
      workspace_id: c.workspaceId,
      workspace_name: nameOf.get(c.workspaceId) ?? '',
      at: c.submittedForReviewAt ? c.submittedForReviewAt.toISOString() : null,
    })),
  ]

  return {
    totals: {
      clients: clients.length,
      open_tasks: sum((c) => c.open_tasks),
      overdue_tasks: sum((c) => c.overdue_tasks),
      in_review: sum((c) => c.in_review),
      scheduled_week: sum((c) => c.scheduled_week),
      published_week: sum((c) => c.published_week),
    },
    clients,
    attention,
    upcoming: upcomingList
      .filter((c) => c.scheduledAt)
      .map((c) => ({
        id: c.id,
        title: c.title,
        workspace_id: c.workspaceId,
        workspace_name: nameOf.get(c.workspaceId) ?? '',
        at: (c.scheduledAt as Date).toISOString(),
        platform: c.platform,
      })),
  }
}

export interface AgencyTask {
  id: string
  title: string
  status: string
  priority: string
  due_date: string | null
  overdue: boolean
  workspace_id: string
  workspace_name: string
  assignee_name: string | null
}

async function getAgencyTasks(ctx: ApiCtx | null): Promise<AgencyTask[]> {
  requireUserCtx(ctx)
  const workspaces = ((await getWorkspaces(ctx)) as WorkspaceRow[]).filter((w) => !w.archived_at)
  if (workspaces.length === 0) return []
  const nameOf = new Map(workspaces.map((w) => [w.id, w.name]))
  const tasks = await prisma.task.findMany({
    where: { workspaceId: { in: workspaces.map((w) => w.id) }, deletedAt: null, status: { not: 'done' } },
    orderBy: [{ dueDate: { sort: 'asc', nulls: 'last' } }, { createdAt: 'desc' }],
    take: 300,
    select: { id: true, title: true, status: true, priority: true, dueDate: true, workspaceId: true, assignedToId: true },
  })
  const assigneeIds = [...new Set(tasks.map((t) => t.assignedToId).filter(Boolean))] as string[]
  const names = new Map<string, string | null>()
  if (assigneeIds.length > 0) {
    const profiles = await prisma.profile.findMany({
      where: { userId: { in: assigneeIds } },
      select: { userId: true, displayName: true },
    })
    for (const p of profiles) names.set(p.userId, p.displayName)
  }
  const now = Date.now()
  return tasks.map((t) => ({
    id: t.id,
    title: t.title,
    status: t.status,
    priority: t.priority,
    due_date: t.dueDate ? t.dueDate.toISOString() : null,
    overdue: !!t.dueDate && t.dueDate.getTime() < now,
    workspace_id: t.workspaceId,
    workspace_name: nameOf.get(t.workspaceId) ?? '',
    assignee_name: t.assignedToId ? names.get(t.assignedToId) ?? null : null,
  }))
}

export const workspaceHandlers: Record<string, Handler> = {
  getAgencyTasks: (ctx) => getAgencyTasks(ctx),
  getAgencyOverview: (ctx) => getAgencyOverview(ctx),
  createWorkspace: (ctx, input) => createWorkspace(ctx, input),
  canAccessWorkspace: (ctx, id) => canAccessWorkspace(ctx, id),
  getWorkspaces: (ctx) => getWorkspaces(ctx),
  getWorkspaceManagementData: (ctx) => getWorkspaceManagementData(ctx),
  updateWorkspaceSettings: (ctx, id, input) => updateWorkspaceSettings(ctx, id, input),
  changeWorkspaceStatus: (ctx, id, status) => changeWorkspaceStatus(ctx, id, status),
  archiveWorkspace: (ctx, id) => archiveWorkspace(ctx, id),
}
