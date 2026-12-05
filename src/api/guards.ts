import { prisma } from '@/lib/prisma'
import { pick } from '@/lib/i18n/pick'
import { normalizeRole, roleLevel } from './roles'
import type { WorkspaceRole } from '@/types/roles'
import type { ApiCtx } from './context'
import {
  MEMBER_PERMISSIONS,
  isMemberPermission,
  resolvePermissions,
  type MemberPermission,
} from '@/lib/member-permissions'

/**
 * Third argument of requireWorkspaceAccessCtx: either a legacy role level or
 * one of the eight member permissions. Permission keys win, so `'media'` means
 * "may use the media library", not "is at least an employee".
 */
type MinRole = WorkspaceRole | 'viewer' | 'editor' | 'owner' | 'any' | MemberPermission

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
const memberCache = new Map<string, { role: string | null; permissions: unknown; exp: number }>()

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
    return { user, role: 'admin' as WorkspaceRole, permissions: [...MEMBER_PERMISSIONS] as MemberPermission[], workspaceId, ownerId }
  }

  const key = `${workspaceId}:${user.id}`
  let memberEntry = memberCache.get(key)
  if (!memberEntry || memberEntry.exp <= now) {
    const member = await prisma.workspaceMember.findFirst({
      where: { workspaceId, userId: user.id, acceptedAt: { not: null } },
      select: { role: true, permissions: true },
    })
    memberEntry = { role: member ? (member.role as string) : null, permissions: member ? member.permissions : null, exp: now + ACCESS_TTL_MS }
    if (member) {
      capMap(memberCache)
      memberCache.set(key, memberEntry)
    }
  }
  if (memberEntry.role === null) throw new Error('Forbidden')

  const role = normalizeRole(memberEntry.role)
  const permissions = resolvePermissions(role, memberEntry.permissions)
  if (isMemberPermission(minRole)) {
    if (!permissions.includes(minRole)) throw new Error('Forbidden')
  } else {
    const min = minRole === 'any' || minRole === 'viewer' || minRole === 'employee' ? 'employee' : normalizeRole(minRole)
    if (roleLevel(role) < roleLevel(min)) throw new Error('Forbidden')
  }

  return { user, role, permissions, workspaceId, ownerId }
}

/** Access check that needs one specific permission instead of a role level. */
export async function requirePermissionCtx(ctx: ApiCtx | null, workspaceId: string, permission: MemberPermission) {
  const access = await requireWorkspaceAccessCtx(ctx, workspaceId, 'any')
  if (!access.permissions.includes(permission)) throw new Error('Forbidden')
  return access
}

/**
 * Assert a workspace is not suspended or archived. Every workspace-scoped
 * mutation must call this (directly or via requireWorkspaceOwnerCtx /
 * requireContentOwnerCtx) so an admin suspension actually freezes the
 * workspace and archiving makes it read-only.
 */
export async function assertWorkspaceWritable(ctx: ApiCtx | null, workspaceId: string) {
  const lang = ctx?.lang ?? 'ar'
  const ws = await prisma.workspace.findUnique({
    where: { id: workspaceId },
    select: { suspendedByAdmin: true, archivedAt: true, trialReadOnlyAt: true, paymentFrozenAt: true },
  })
  if (!ws) return // the access guard already rejects missing workspaces
  if (ws.suspendedByAdmin) {
    throw new Error(pick(lang, 'This workspace has been suspended by the platform. Contact support.', '\u062a\u0645 \u0625\u064a\u0642\u0627\u0641 \u0645\u0633\u0627\u062d\u0629 \u0627\u0644\u0639\u0645\u0644 \u0647\u0630\u0647 \u0645\u0646 \u0642\u0628\u0644 \u0627\u0644\u0645\u0646\u0635\u0629. \u062a\u0648\u0627\u0635\u0644 \u0645\u0639 \u0627\u0644\u062f\u0639\u0645.'))
  }
  if (ws.paymentFrozenAt) {
    throw new Error(pick(lang, 'This workspace is frozen because the renewal payment was not received. Everything is kept - subscribe to unfreeze it.', 'مساحة العمل مجمدة لأن دفعة التجديد ماوصلتش. كل حاجة محفوظة — اشترك لفتحها.'))
  }
  if (ws.trialReadOnlyAt) {
    throw new Error(pick(lang, 'Your free trial has ended, so this workspace is read-only. Subscribe to keep working - your content is safe.', '\u0627\u0646\u062a\u0647\u062a \u0627\u0644\u0641\u062a\u0631\u0629 \u0627\u0644\u062a\u062c\u0631\u064a\u0628\u064a\u0629\u060c \u0648\u0645\u0633\u0627\u062d\u0629 \u0627\u0644\u0639\u0645\u0644 \u0644\u0644\u0642\u0631\u0627\u0621\u0629 \u0641\u0642\u0637 \u0627\u0644\u0622\u0646. \u0627\u0634\u062a\u0631\u0643 \u0644\u0645\u062a\u0627\u0628\u0639\u0629 \u0627\u0644\u0639\u0645\u0644 \u2014 \u0645\u062d\u062a\u0648\u0627\u0643 \u0645\u062d\u0641\u0648\u0638.'))
  }
  if (ws.archivedAt) {
    throw new Error(pick(lang, 'This workspace is archived and read-only. Restore it to make changes.', '\u0645\u0633\u0627\u062d\u0629 \u0627\u0644\u0639\u0645\u0644 \u0647\u0630\u0647 \u0645\u0624\u0631\u0634\u0641\u0629 \u0648\u0644\u0644\u0642\u0631\u0627\u0621\u0629 \u0641\u0642\u0637. \u0627\u0633\u062a\u0639\u062f\u0647\u0627 \u0644\u0625\u062c\u0631\u0627\u0621 \u062a\u063a\u064a\u064a\u0631\u0627\u062a.'))
  }
}

export async function requireWorkspaceOwnerCtx(ctx: ApiCtx | null, workspaceId: string, permission: MemberPermission = 'content_edit') {
  const result = await requirePermissionCtx(ctx, workspaceId, permission)
  // Manager/owner routes are mutations (create/update/delete/connect/share)
  // across every handler, so a suspended or archived workspace stops here.
  await assertWorkspaceWritable(ctx, workspaceId)
  return result
}

export async function requireContentOwnerCtx(ctx: ApiCtx | null, contentId: string) {
  const { user } = requireUserCtx(ctx)
  const content = await prisma.content.findUnique({
    where: { id: contentId },
    select: { id: true, workspaceId: true },
  })
  if (!content) throw new Error('Content not found')
  await requirePermissionCtx(ctx, content.workspaceId, 'content_edit')
  await assertWorkspaceWritable(ctx, content.workspaceId)
  return { user, content }
}
