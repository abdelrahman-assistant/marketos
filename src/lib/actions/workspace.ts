'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import { getServerLang, pick } from '@/lib/i18n/server'
import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/lib/auth'
import { checkWorkspaceCreationLimit } from './billing'
import { createReferral } from './referrals'
import { rpc } from '@/lib/api-client'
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
  last_activity: string}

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
    await createReferral(referredBy, user.email || undefined)
  }

  revalidatePath('/', 'layout')
  revalidatePath('/workspace')
  return { success: true }
}

// --- API-backed (Fastify owns the data) ---

export async function getWorkspaces(): Promise<Workspace[]> {
  return rpc<Workspace[]>('workspace', 'getWorkspaces')
}

export async function getWorkspaceManagementData(): Promise<WorkspaceManagementData[]> {
  return rpc<WorkspaceManagementData[]>('workspace', 'getWorkspaceManagementData')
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
  const result = await rpc<{ error?: string }>('workspace', 'updateWorkspaceSettings', id, input)
  revalidatePath('/workspace')
  return result
}

export async function changeWorkspaceStatus(
  id: string,
  status: WorkspaceStatus,
): Promise<{ error?: string }> {
  const result = await rpc<{ error?: string }>('workspace', 'changeWorkspaceStatus', id, status)
  revalidatePath('/workspace')
  return result
}

export async function archiveWorkspace(id: string): Promise<{ error?: string }> {
  const result = await rpc<{ error?: string }>('workspace', 'archiveWorkspace', id)

  const cookieStore = await cookies()
  cookieStore.delete('active_workspace')

  revalidatePath('/workspace')
  return result
}
