import { prisma } from '@/lib/prisma'
import { normalizeRole, roleLevel } from './roles'
import type { WorkspaceRole } from '@/types/roles'
import type { ApiCtx } from './context'

type MinRole = WorkspaceRole | 'viewer' | 'editor' | 'owner' | 'any'

export function requireUserCtx(ctx: ApiCtx | null): ApiCtx {
  if (!ctx) throw new Error('Unauthorized')
  return ctx
}

// Short TTL cache of workspace owner + membership lookups. Every workspace
// RPC re-checks access, and a page load fires several of them. 10s of
// staleness on a removed member is accepted; revoking access is rare.
const ACCESS_TTL_MS = 10_000
const ACCESS_CACHE_MAX = 10_000
const ownerCache = new Map<string, { ownerId: string | null; exp: number }>()
const memberCache = new Map<string, { role: string | null; exp: number }>()

function capMap<V>(m: Map<string, V>) {
  if (m.size >= ACCESS_CACHE_MAX) {
    const first = m.keys().next().value
    if (first !== undefined) m.delete(first)
  }
}

export function evictAccessCache(workspaceId?: string) {
  if (!workspaceId) {
    ownerCache.clear()
    memberCache.clear()
    return
  }
  ownerCache.delete(workspaceId)
  for (const k of memberCache.keys()) if (k.startsWith(`${workspaceId}:`)) memberCache.delete(k)
}

export async function requireWorkspaceAccessCtx(
  ctx: ApiCtx | null,
  workspaceId: string,
  minRole: MinRole = 'any',
) {
  const { user } = requireUserCtx(ctx)
  const now = Date.now()

  let ownerEntry = ownerCache.get(workspaceId)
  if (!ownerEntry || ownerEntry.exp <= now) {
    const workspace = await prisma.workspace.findUnique({
      where: { id: workspaceId },
      select: { ownerId: true },
    })
    ownerEntry = { ownerId: workspace ? workspace.ownerId : null, exp: now + ACCESS_TTL_MS }
    if (workspace) {
      capMap(ownerCache)
      ownerCache.set(workspaceId, ownerEntry)
    }
  }
  if (ownerEntry.ownerId === null) throw new Error('Workspace not found')
  const ownerId = ownerEntry.ownerId

  if (ownerId === user.id) {
    return { user, role: 'admin' as WorkspaceRole, workspaceId, ownerId }
  }

  const key = `${workspaceId}:${user.id}`
  let memberEntry = memberCache.get(key)
  if (!memberEntry || memberEntry.exp <= now) {
    const member = await prisma.workspaceMember.findFirst({
      where: { workspaceId, userId: user.id, acceptedAt: { not: null } },
      select: { role: true },
    })
    memberEntry = { role: member ? (member.role as string) : null, exp: now + ACCESS_TTL_MS }
    if (member) {
      capMap(memberCache)
      memberCache.set(key, memberEntry)
    }
  }
  if (memberEntry.role === null) throw new Error('Forbidden')

  const role = normalizeRole(memberEntry.role)
  const min = minRole === 'any' || minRole === 'viewer' || minRole === 'employee' ? 'employee' : normalizeRole(minRole)
  if (roleLevel(role) < roleLevel(min)) throw new Error('Forbidden')

  return { user, role, workspaceId, ownerId }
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
