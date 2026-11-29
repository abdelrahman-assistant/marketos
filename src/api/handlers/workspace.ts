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
  is_owner: boolean
  posts_count: number
  members_count: number
  tasks_count: number
  platforms: string[]
  last_activity: string
}

type WorkspaceRow = Workspace & { suspended_at?: string | null; archived_at?: string | null }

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

export const workspaceHandlers: Record<string, Handler> = {
  createWorkspace: (ctx, input) => createWorkspace(ctx, input),
  canAccessWorkspace: (ctx, id) => canAccessWorkspace(ctx, id),
  getWorkspaces: (ctx) => getWorkspaces(ctx),
  getWorkspaceManagementData: (ctx) => getWorkspaceManagementData(ctx),
  updateWorkspaceSettings: (ctx, id, input) => updateWorkspaceSettings(ctx, id, input),
  changeWorkspaceStatus: (ctx, id, status) => changeWorkspaceStatus(ctx, id, status),
  archiveWorkspace: (ctx, id) => archiveWorkspace(ctx, id),
}
