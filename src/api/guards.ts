import { prisma } from '@/lib/prisma'
import { normalizeRole, roleLevel } from './roles'
import type { WorkspaceRole } from '@/types/roles'
import type { ApiCtx } from './context'

type MinRole = WorkspaceRole | 'viewer' | 'editor' | 'owner' | 'any'

export function requireUserCtx(ctx: ApiCtx | null): ApiCtx {
  if (!ctx) throw new Error('Unauthorized')
  return ctx
}

export async function requireWorkspaceAccessCtx(
  ctx: ApiCtx | null,
  workspaceId: string,
  minRole: MinRole = 'any',
) {
  const { user } = requireUserCtx(ctx)

  const workspace = await prisma.workspace.findUnique({
    where: { id: workspaceId },
    select: { ownerId: true },
  })
  if (!workspace) throw new Error('Workspace not found')

  if (workspace.ownerId === user.id) {
    return { user, role: 'admin' as WorkspaceRole, workspaceId, ownerId: workspace.ownerId }
  }

  const member = await prisma.workspaceMember.findFirst({
    where: { workspaceId, userId: user.id, acceptedAt: { not: null } },
    select: { role: true },
  })
  if (!member) throw new Error('Forbidden')

  const role = normalizeRole(member.role)
  const min = minRole === 'any' || minRole === 'viewer' || minRole === 'employee' ? 'employee' : normalizeRole(minRole)
  if (roleLevel(role) < roleLevel(min)) throw new Error('Forbidden')

  return { user, role, workspaceId, ownerId: workspace.ownerId }
}

export async function requireWorkspaceOwnerCtx(ctx: ApiCtx | null, workspaceId: string) {
  return requireWorkspaceAccessCtx(ctx, workspaceId, 'manager')
}

export async function requireContentOwnerCtx(ctx: ApiCtx | null, contentId: string) {
  const { user } = requireUserCtx(ctx)
  const content = await prisma.content.findUnique({
    where: { id: contentId },
    select: { id: true, workspaceId: true },
  })
  if (!content) throw new Error('Content not found')
  await requireWorkspaceAccessCtx(ctx, content.workspaceId, 'manager')
  return { user, content }
}
