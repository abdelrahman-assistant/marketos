'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import { getServerLang, pick } from '@/lib/i18n/server'
import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/lib/auth'
import { checkWorkspaceCreationLimit } from './billing'
import { createReferral } from './referrals'
import { requireWorkspaceAccess } from './members'
import { mapWorkspace } from '@/lib/mappers'
import type { Workspace } from '@/types'

export type WorkspaceState = { error?: string; code?: string; success?: boolean } | undefined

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

export async function createWorkspace(_prevState: WorkspaceState, formData: FormData) {
  const user = await getCurrentUser()
  if (!user) {
    return { error: pick(await getServerLang(), 'You must be logged in', 'يجب تسجيل الدخول') }
  }

  const name = formData.get('name') as string
  const description = formData.get('description') as string | null
  const logo_url = formData.get('logo_url') as string | null
  const theme_color = formData.get('theme_color') as string | null

  if (!name || name.trim().length === 0) {
    return { error: pick(await getServerLang(), 'Workspace name is required', 'اسم مساحة العمل مطلوب') }
  }

  const limitCheck = await checkWorkspaceCreationLimit()
  if (!limitCheck.allowed) {
    return { error: pick(await getServerLang(), 'Workspace limit reached', 'تم الوصول إلى الحد الأقصى لمساحات العمل'), code: 'workspace_limit' }
  }

  const workspace = await prisma.workspace.create({
    data: { 
      name: name.trim(), 
      description: description?.trim() || null,
      logoUrl: logo_url || null,
      themeColor: theme_color || null,
      ownerId: user.id, 
      settings: {} 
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
    await createReferral(referredBy, user.email || undefined)
  }

  revalidatePath('/', 'layout')
  revalidatePath('/workspace')
  return { success: true }
}

export async function getWorkspaces(): Promise<Workspace[]> {
  const user = await getCurrentUser()
  if (!user) return []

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

export async function getWorkspaceManagementData(): Promise<WorkspaceManagementData[]> {
  const user = await getCurrentUser()
  if (!user) return []

  const workspaces = (await getWorkspaces()) as WorkspaceRow[]
  if (workspaces.length === 0) return []

  const ids = workspaces.map((w) => w.id)

  const [contentRows, platformRows, memberRows, taskRows] = await Promise.all([
    prisma.content.findMany({
      where: { workspaceId: { in: ids }, deletedAt: null },
      select: { workspaceId: true, updatedAt: true, createdAt: true },
    }),
    prisma.connectedAccount.findMany({
      where: { workspaceId: { in: ids } },
      select: { workspaceId: true, platform: true },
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

  const platformsByWorkspace = new Map<string, Set<string>>()
  for (const p of platformRows) {
    if (!platformsByWorkspace.has(p.workspaceId)) platformsByWorkspace.set(p.workspaceId, new Set())
    platformsByWorkspace.get(p.workspaceId)!.add(p.platform)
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
      platforms: [...(platformsByWorkspace.get(w.id) || [])],
      last_activity: stats?.lastActivity || w.created_at,
    }
  })
}

export async function activateWorkspace(workspaceId: string) {
  const user = await getCurrentUser()
  if (!user) {
    redirect('/login')
  }

  const owned = await prisma.workspace.findFirst({
    where: { id: workspaceId, ownerId: user.id, deletedAt: null },
    select: { id: true },
  })
  if (!owned) {
    const member = await prisma.workspaceMember.findFirst({
      where: { workspaceId, userId: user.id, acceptedAt: { not: null } },
      select: { workspaceId: true },
    })
    if (!member) redirect('/workspace')
  }

  const cookieStore = await cookies()
  cookieStore.set('active_workspace', workspaceId, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
  })

  redirect(`/workspace/${workspaceId}/dashboard`)
}

export interface WorkspaceSettingsInput {
  name: string
  description?: string | null
  logo_url?: string | null
  theme_color?: string | null
  status?: WorkspaceStatus
}

export async function updateWorkspaceSettings(
  id: string,
  input: WorkspaceSettingsInput,
): Promise<{ error?: string }> {
  await requireWorkspaceAccess(id, 'manager')

  const trimmedName = input.name.trim()
  if (!trimmedName) return { error: pick(await getServerLang(), 'Workspace name is required', 'اسم مساحة العمل مطلوب') }

  const allowedStatuses: WorkspaceStatus[] = ['active', 'paused', 'archived']
  const status = input.status && allowedStatuses.includes(input.status) ? input.status : undefined

  const themeColor = input.theme_color?.trim() || null
  const validColor =
    themeColor === null || /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(themeColor)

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

  await prisma.workspace.update({ where: { id }, data: updates })
  revalidatePath('/workspace')
  return {}
}

export async function changeWorkspaceStatus(
  id: string,
  status: WorkspaceStatus,
): Promise<{ error?: string }> {
  await requireWorkspaceAccess(id, 'admin')

  const allowedStatuses: WorkspaceStatus[] = ['active', 'paused', 'archived']
  if (!allowedStatuses.includes(status)) return { error: pick(await getServerLang(), 'Invalid status', 'حالة غير صالحة') }

  await prisma.workspace.update({
    where: { id },
    data: {
      suspendedAt: status === 'paused' ? new Date() : null,
      archivedAt: status === 'archived' ? new Date() : null,
    },
  })
  revalidatePath('/workspace')
  return {}
}

export async function archiveWorkspace(id: string): Promise<{ error?: string }> {
  await requireWorkspaceAccess(id, 'admin')

  await prisma.workspace.update({ where: { id }, data: { deletedAt: new Date() } })

  const cookieStore = await cookies()
  cookieStore.delete('active_workspace')

  revalidatePath('/workspace')
  return {}
}
