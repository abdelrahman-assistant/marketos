import { cookies } from 'next/headers'
import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/lib/auth'
import { mapWorkspace } from '@/lib/mappers'
import type { Workspace } from '@/types'

const ACTIVE_WORKSPACE_COOKIE = 'active_workspace'

async function getActiveWorkspaceId(userId: string): Promise<string | null> {
  const cookieStore = await cookies()
  const activeId = cookieStore.get(ACTIVE_WORKSPACE_COOKIE)?.value
  if (!activeId) return null

  const owned = await prisma.workspace.findFirst({
    where: { id: activeId, ownerId: userId, deletedAt: null },
    select: { id: true },
  })
  if (owned?.id) return owned.id

  const member = await prisma.workspaceMember.findFirst({
    where: { workspaceId: activeId, userId, acceptedAt: { not: null } },
    select: { workspaceId: true },
  })
  return member?.workspaceId || null
}

export async function getUserWorkspaceId(): Promise<string | null> {
  const user = await getCurrentUser()
  if (!user) return null

  const activeId = await getActiveWorkspaceId(user.id)
  if (activeId) return activeId

  const owned = await prisma.workspace.findFirst({
    where: { ownerId: user.id, deletedAt: null },
    orderBy: { createdAt: 'asc' },
    select: { id: true },
  })
  if (owned?.id) return owned.id

  const memberWorkspace = await prisma.workspaceMember.findFirst({
    where: { userId: user.id, acceptedAt: { not: null } },
    orderBy: { invitedAt: 'asc' },
    select: { workspaceId: true },
  })
  return memberWorkspace?.workspaceId || null
}

export async function getWorkspace(): Promise<Workspace | null> {
  const user = await getCurrentUser()
  if (!user) return null

  const activeId = await getActiveWorkspaceId(user.id)
  if (activeId) {
    const active = await prisma.workspace.findFirst({
      where: { id: activeId, deletedAt: null },
    })
    if (active) return mapWorkspace(active)
  }

  const owned = await prisma.workspace.findFirst({
    where: { ownerId: user.id, deletedAt: null },
    orderBy: { createdAt: 'asc' },
  })
  if (owned) return mapWorkspace(owned)

  const member = await prisma.workspaceMember.findFirst({
    where: { userId: user.id, acceptedAt: { not: null } },
    orderBy: { invitedAt: 'asc' },
    select: { workspaceId: true },
  })
  if (member?.workspaceId) {
    const workspace = await prisma.workspace.findFirst({
      where: { id: member.workspaceId, deletedAt: null },
    })
    return workspace ? mapWorkspace(workspace) : null
  }

  return null
}
