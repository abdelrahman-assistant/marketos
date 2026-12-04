
import { prisma } from '@/lib/prisma'
import { getUserByEmail, createUser, updatePassword, evictSessionCache } from '../auth-core'
import { getSiteUrl } from '@/lib/urls'
import { hasPermission, allowedRolesForInvite, LEGACY_ROLE_MAP } from '@/lib/permissions'
import { resolvePermissions, sanitizePermissions, type MemberPermission } from '@/lib/member-permissions'
import { isWorkspaceRole, type WorkspaceRole, type Capability } from '@/types/roles'

export type WorkspaceMember = {
  id: string
  workspace_id: string
  user_id: string | null
  email: string | null
  role: WorkspaceRole
  /** Free-text job title the owner typed, e.g. "Social Media Manager". */
  job_title: string | null
  /** The eight checklist permissions, resolved (never null). */
  permissions: MemberPermission[]
  invited_by: string | null
  invite_token: string | null
  invited_at: string
  accepted_at: string | null
}

export type Role = WorkspaceRole
export type RoleCapability = Capability

export type MinRole = WorkspaceRole | 'viewer' | 'editor' | 'owner' | 'any'

function normalizeRole(value: string | null | undefined): WorkspaceRole {
  if (isWorkspaceRole(value)) return value
  return LEGACY_ROLE_MAP[value ?? ''] ?? 'employee'
}


import type { ApiCtx } from '../context'
import { evictAccessCache, requireUserCtx, requireWorkspaceAccessCtx, requireWorkspaceOwnerCtx, requireContentOwnerCtx } from '../guards'
import type { Handler } from '../rpc'
export async function getWorkspaceMembers(ctx: ApiCtx | null, workspaceId: string) {
  const { role } = await requireWorkspaceAccessCtx(ctx, workspaceId, 'any')

  const members = await prisma.workspaceMember.findMany({
    where: { workspaceId },
    orderBy: { invitedAt: 'asc' },
  })

  const userIds = members.map((m) => m.userId).filter(Boolean) as string[]
  const profiles = userIds.length
    ? await prisma.profile.findMany({
        where: { userId: { in: userIds } },
        select: { userId: true, displayName: true, avatarUrl: true },
      })
    : []
  const profileMap = new Map(profiles.map((p) => [p.userId, p]))

  const canSeeInvitedBy = hasPermission(role, 'members:view-invited-by')

  return members.map((m) => ({
    id: m.id,
    workspace_id: m.workspaceId,
    user_id: m.userId,
    email: m.email,
    role: normalizeRole(m.role),
    job_title: m.jobTitle ?? null,
    permissions: resolvePermissions(normalizeRole(m.role), m.permissions),
    invited_by: canSeeInvitedBy ? m.invitedBy : null,
    invite_token: m.inviteToken,
    invited_at: m.invitedAt.toISOString(),
    accepted_at: m.acceptedAt ? m.acceptedAt.toISOString() : null,
    display_name: m.userId ? profileMap.get(m.userId)?.displayName || null : null,
    avatar_url: m.userId ? profileMap.get(m.userId)?.avatarUrl || null : null,
  }))
}

export type MemberWithProfile = Awaited<ReturnType<typeof getWorkspaceMembers>>[number]

export type InviteMemberResult =
  | { sentByEmail: true; inviteUrl?: never }
  | { sentByEmail: false; inviteUrl: string }

// ---------------------------------------------------------------------------
// FUTURE FEATURE — email-based invitations
// ---------------------------------------------------------------------------
// Manual user creation (createMember below) is the current MVP flow for adding
// people to a workspace — the Admin/Manager picks a role and an initial
// password, and the new user can sign in immediately.
//
// The email-invitation flow that follows (inviteMember, assignManagerToWorkspace,
// getInviteContext, acceptInvite) is PRESERVED for a future email-delivery
// integration (e.g. Resend).
// ---------------------------------------------------------------------------

export type CreateMemberResult = { status: 'created' | 'existing' }

export type OwnedWorkspace = {
  id: string
  name: string
  logoUrl: string | null
  themeColor: string | null
}

export async function getOwnedWorkspaces(ctx: ApiCtx | null): Promise<OwnedWorkspace[]> {
  const user = (ctx?.user ?? null)
  if (!user) return []

  const owned = await prisma.workspace.findMany({
    where: { ownerId: user.id, deletedAt: null },
    select: { id: true, name: true, logoUrl: true, themeColor: true },
    orderBy: { createdAt: 'asc' },
  })

  return owned.map((w) => ({
    id: w.id,
    name: w.name,
    logoUrl: w.logoUrl,
    themeColor: w.themeColor,
  }))
}

export async function createMember(ctx: ApiCtx | null, 
  workspaceId: string,
  input: {
    name: string
    email: string
    password: string
    role: WorkspaceRole
    /** Free text, shown next to the name. Not a permission. */
    jobTitle?: string | null
    /** The eight checklist permissions. Omitted = the role's defaults. */
    permissions?: string[]
    workspaceIds?: string[]
  },
): Promise<CreateMemberResult> {
  const { user, role: callerRole, permissions: callerPermissions } = await requireWorkspaceAccessCtx(ctx, workspaceId, 'any')

  if (input.role === 'admin') throw new Error('You cannot create an Admin — the Admin is the workspace owner')
  // Adding a teammate is the "team and settings" permission, not a role level.
  if (!callerPermissions.includes('team')) throw new Error('Forbidden')
  if (input.role === 'manager') {
    if (!hasPermission(callerRole, 'members:invite:manager')) throw new Error('Forbidden')
  } else if (!hasPermission(callerRole, 'members:invite:employee')) {
    throw new Error('Forbidden')
  }

  const normalizedEmail = input.email.trim().toLowerCase()
  if (!normalizedEmail || !normalizedEmail.includes('@')) throw new Error('Valid email is required')
  if (!input.name.trim()) throw new Error('Name is required')
  if (!input.password || input.password.length < 6) throw new Error('Password must be at least 6 characters')

  const targetWorkspaceIds = Array.from(
    new Set(input.workspaceIds && input.workspaceIds.length > 0 ? input.workspaceIds : [workspaceId]),
  )
  // The caller must be allowed to invite into every target workspace.
  for (const wsId of targetWorkspaceIds) {
    if (wsId === workspaceId) continue
    const access = await requireWorkspaceAccessCtx(ctx, wsId, 'any')
    const ok =
      input.role === 'manager'
        ? hasPermission(access.role, 'members:invite:manager')
        : hasPermission(access.role, 'members:invite:employee')
    if (!ok) throw new Error('Forbidden')
  }

  const existing = await prisma.workspaceMember.findFirst({
    where: {
      workspaceId,
      OR: [{ email: normalizedEmail }, { userId: normalizedEmail }],
    },
    select: { id: true, email: true, userId: true, acceptedAt: true },
  })

  if (existing) {
    if (existing.acceptedAt) throw new Error('User is already a member of this workspace')
    throw new Error('An invitation has already been sent to this email')
  }

  const displayName = input.name.trim()
  const jobTitle = typeof input.jobTitle === 'string' ? input.jobTitle.trim().slice(0, 80) || null : null
  const checklist = sanitizePermissions(input.permissions)

  let targetUser = await getUserByEmail(normalizedEmail)
  let status: CreateMemberResult['status'] = 'created'

  if (!targetUser) {
    targetUser = await createUser(normalizedEmail, input.password, { displayName })
  } else {
    status = 'existing'
  }

  for (const wsId of targetWorkspaceIds) {
    const existingInWs = await prisma.workspaceMember.findFirst({
      where: {
        workspaceId: wsId,
        OR: [{ email: normalizedEmail }, { userId: targetUser.id }],
      },
    })

    if (!existingInWs) {
      await prisma.workspaceMember.create({
        data: {
          workspaceId: wsId,
          userId: targetUser.id,
          email: normalizedEmail,
          role: input.role,
          jobTitle,
          ...(checklist ? { permissions: checklist } : {}),
          invitedBy: user.id,
          invitedAt: new Date(),
          acceptedAt: new Date(),
        },
      })
    } else {
      await prisma.workspaceMember.update({
        where: { id: existingInWs.id },
        data: {
          userId: targetUser.id,
          role: input.role,
          jobTitle,
          ...(checklist ? { permissions: checklist } : {}),
          acceptedAt: existingInWs.acceptedAt || new Date(),
        },
      })
    }
  }
  return { status }
}

/**
 * What the signed-in user may do in this workspace. The UI hides buttons from
 * this list; every action re-checks the same permission on the server.
 */
export async function getWorkspaceCaps(ctx: ApiCtx | null, workspaceId: string) {
  const access = await requireWorkspaceAccessCtx(ctx, workspaceId, 'any')
  return {
    role: access.role,
    permissions: access.permissions,
    is_owner: access.ownerId === access.user.id,
  }
}

/** Edit a member's job title and permission checklist. Needs the "team" permission. */
export async function updateMemberAccess(
  ctx: ApiCtx | null,
  workspaceId: string,
  memberId: string,
  input: { jobTitle?: string | null; permissions?: string[] },
) {
  const access = await requireWorkspaceAccessCtx(ctx, workspaceId, 'team')

  const member = await prisma.workspaceMember.findFirst({
    where: { id: memberId, workspaceId },
    select: { id: true, userId: true, role: true },
  })
  if (!member) throw new Error('Member not found')
  if (member.userId && member.userId === access.ownerId) throw new Error('The workspace owner always has every permission')

  const checklist = sanitizePermissions(input.permissions)
  await prisma.workspaceMember.update({
    where: { id: memberId },
    data: {
      ...(input.jobTitle !== undefined
        ? { jobTitle: typeof input.jobTitle === 'string' ? input.jobTitle.trim().slice(0, 80) || null : null }
        : {}),
      ...(checklist ? { permissions: checklist } : {}),
    },
  })
  // A changed checklist must take effect on the next request, not in 10s.
  evictAccessCache(workspaceId)
  return { ok: true }
}

export async function resetMemberPassword(ctx: ApiCtx | null, workspaceId: string, memberId: string, newPassword: string) {
  const { user, role } = await requireWorkspaceAccessCtx(ctx, workspaceId, 'any')

  const member = await prisma.workspaceMember.findFirst({
    where: { id: memberId, workspaceId },
    select: { userId: true, role: true },
  })

  if (!member) throw new Error('Member not found')
  if (!member.userId) throw new Error('This member does not have an account yet')
  if (member.userId === user.id) throw new Error('Cannot reset your own password')
  if (newPassword.length < 6) throw new Error('Password must be at least 6 characters')

  const targetRole = normalizeRole(member.role)
  if (targetRole === 'admin') throw new Error('Cannot reset the workspace Admin password')

  const capability: Capability =
    targetRole === 'manager' ? 'members:remove:manager' : 'members:remove:employee'
  if (!hasPermission(role, capability)) throw new Error('Forbidden')

  await updatePassword(member.userId, newPassword)
}

export async function inviteMember(ctx: ApiCtx | null, 
  workspaceId: string,
  email: string,
  role: WorkspaceRole,
): Promise<InviteMemberResult> {
  const { user, role: callerRole } = await requireWorkspaceAccessCtx(ctx, workspaceId, 'any')

  if (role === 'admin') throw new Error('You cannot invite an Admin')
  if (role === 'manager') {
    if (!hasPermission(callerRole, 'members:invite:manager')) throw new Error('Forbidden')
  } else {
    if (!hasPermission(callerRole, 'members:invite:employee')) throw new Error('Forbidden')
  }

  const normalizedEmail = email.trim().toLowerCase()
  if (!normalizedEmail || !normalizedEmail.includes('@')) throw new Error('Valid email is required')

  const existing = await prisma.workspaceMember.findFirst({
    where: {
      workspaceId,
      OR: [{ email: normalizedEmail }, { userId: normalizedEmail }],
    },
    select: { id: true, email: true, userId: true, acceptedAt: true },
  })

  if (existing) {
    if (existing.acceptedAt) throw new Error('User is already a member of this workspace')
    throw new Error('An invitation has already been sent to this email')
  }

  const invite = await prisma.workspaceMember.create({
    data: {
      workspaceId,
      email: normalizedEmail,
      role,
      invitedBy: user.id,
      inviteToken: crypto.randomUUID(),
      invitedAt: new Date(),
    },
  })
  const inviteUrl = `${getSiteUrl()}/accept-invite?token=${invite.inviteToken}`

  // Invitation email (never break the invite on failure)
  try {
    const ws = await prisma.workspace.findUnique({
      where: { id: workspaceId },
      select: { name: true },
    })
    const { sendWorkspaceInvite } = await import('@/lib/resend/send')
    const inviterName = user.displayName || user.email?.split('@')[0] || ''
    await sendWorkspaceInvite(normalizedEmail, {
      inviteeName: normalizedEmail.split('@')[0],
      inviterName,
      workspaceName: ws?.name || '',
      role,
      url: inviteUrl,
    })
  } catch (err) {
    console.error('[email] workspace invite failed:', err)
  }

  return { sentByEmail: false, inviteUrl }
}

export async function assignManagerToWorkspace(ctx: ApiCtx | null, workspaceId: string, email: string): Promise<InviteMemberResult> {
  const { role } = await requireWorkspaceAccessCtx(ctx, workspaceId, 'any')
  if (!hasPermission(role, 'members:assign-manager')) throw new Error('Forbidden')
  return inviteMember(ctx, workspaceId, email, 'manager')
}

export interface InviteContext {
  workspaceId: string
  workspaceName: string
  role: WorkspaceRole
  email: string
}

export async function getInviteContext(ctx: ApiCtx | null, token: string | null): Promise<InviteContext | null> {
  const user = (ctx?.user ?? null)
  if (!user) return null
  if (!user.email) return null

  const invite = await prisma.workspaceMember.findFirst({
    where: {
      acceptedAt: null,
      email: user.email,
      ...(token ? { inviteToken: token } : {}),
    },
    orderBy: { invitedAt: 'asc' },
    include: { workspace: { select: { name: true } } },
  })

  if (!invite) return null
  if (invite.email && invite.email.toLowerCase() !== (user.email || '').toLowerCase()) return null

  return {
    workspaceId: invite.workspaceId,
    workspaceName: invite.workspace?.name || 'a workspace',
    role: normalizeRole(invite.role),
    email: invite.email || user.email || '',
  }
}

export async function acceptInvite(ctx: ApiCtx | null, token: string | null): Promise<{ workspaceId: string }> {
  const user = (ctx?.user ?? null)
  if (!user) throw new Error('Unauthorized')
  if (!user.email) throw new Error('Account email is required')

  const invite = await prisma.workspaceMember.findFirst({
    where: token ? { inviteToken: token } : { email: user.email, acceptedAt: null },
    orderBy: { invitedAt: 'asc' },
  })

  if (!invite) throw new Error('Invite not found')
  if (invite.acceptedAt) throw new Error('Invite has already been accepted')
  if (invite.userId && invite.userId !== user.id) throw new Error('This invite was sent to a different user')
  if (invite.email && invite.email.toLowerCase() !== user.email.toLowerCase()) {
    throw new Error(`This invite was sent to ${invite.email}, but you are logged in as ${user.email}`)
  }

  await prisma.workspaceMember.update({
    where: { id: invite.id },
    data: { userId: user.id, acceptedAt: new Date() },
  })
  return { workspaceId: invite.workspaceId }
}

export async function removeMember(ctx: ApiCtx | null, workspaceId: string, memberId: string) {
  const { user, role } = await requireWorkspaceAccessCtx(ctx, workspaceId, 'any')

  const workspace = await prisma.workspace.findUnique({
    where: { id: workspaceId },
    select: { ownerId: true },
  })

  const member = await prisma.workspaceMember.findFirst({
    where: { id: memberId, workspaceId },
    select: { userId: true, role: true },
  })

  if (!member) throw new Error('Member not found')
  if (member.userId && member.userId === workspace?.ownerId) throw new Error('Cannot remove the workspace owner')
  if (member.userId === user.id) throw new Error('Cannot remove yourself')

  const capability: Capability =
    normalizeRole(member.role) === 'manager' ? 'members:remove:manager' : 'members:remove:employee'

  if (!hasPermission(role, capability)) throw new Error('Forbidden')

  await prisma.workspaceMember.deleteMany({ where: { id: memberId, workspaceId } })

  if (member.userId && member.userId !== workspace?.ownerId && member.userId !== user.id) {
    await deleteOrphanedUser(member.userId)
  }
}

async function deleteOrphanedUser(userId: string) {
  const remainingMemberships = await prisma.workspaceMember.findFirst({
    where: { userId },
    select: { id: true },
  })
  if (remainingMemberships) return

  const ownedWorkspaces = await prisma.workspace.findFirst({
    where: { ownerId: userId },
    select: { id: true },
  })
  if (ownedWorkspaces) return

  try {
    await prisma.profile.deleteMany({ where: { userId } })
    evictSessionCache(userId)
    await prisma.session.deleteMany({ where: { userId } })
    await prisma.user.delete({ where: { id: userId } })
  } catch (err) {
    console.error('Failed to clean up removed user:', err)
  }
}

export async function changeMemberRole(ctx: ApiCtx | null, workspaceId: string, memberId: string, newRole: WorkspaceRole) {
  const { user, role } = await requireWorkspaceAccessCtx(ctx, workspaceId, 'any')

  if (!hasPermission(role, 'members:change-role')) throw new Error('Forbidden')
  if (newRole === 'admin') throw new Error('Cannot assign the Admin role')

  const member = await prisma.workspaceMember.findFirst({
    where: { id: memberId, workspaceId },
    select: { role: true, userId: true },
  })

  if (!member) throw new Error('Member not found')
  if (member.userId === user.id) throw new Error('Cannot change your own role')

  const workspace = await prisma.workspace.findUnique({
    where: { id: workspaceId },
    select: { ownerId: true },
  })
  if (member.userId && member.userId === workspace?.ownerId) throw new Error('Cannot change the workspace owner role')

  await prisma.workspaceMember.updateMany({
    where: { id: memberId, workspaceId },
    data: { role: newRole },
  })
}

export async function getWorkspaceRole(ctx: ApiCtx | null, workspaceId: string): Promise<WorkspaceRole | null> {
  const user = (ctx?.user ?? null)
  if (!user) return null

  const workspace = await prisma.workspace.findUnique({
    where: { id: workspaceId },
    select: { ownerId: true },
  })

  if (!workspace) return null
  if (workspace.ownerId === user.id) return 'admin'

  const member = await prisma.workspaceMember.findFirst({
    where: { workspaceId, userId: user.id, acceptedAt: { not: null } },
    select: { role: true },
  })

  if (!member) return null
  return normalizeRole(member.role)
}

// ── Agency-level members ─────────────────────────────────────────────────
// A member is one user account. Access to each workspace is a WorkspaceMember row
// (role per workspace). The agency owner manages all of it from one page.
export type AgencyMember = {
  user_id: string | null
  email: string | null
  display_name: string | null
  /** Free-text job title set when the member was created. */
  job_title: string | null
  pending: boolean
  assignments: { workspace_id: string; member_id: string; role: WorkspaceRole }[]
}

export async function getAgencyMembers(ctx: ApiCtx | null): Promise<{ workspaces: OwnedWorkspace[]; members: AgencyMember[] }> {
  const user = (await requireUserCtx(ctx)).user
  const workspaces = await getOwnedWorkspaces(ctx)
  if (workspaces.length === 0) return { workspaces, members: [] }
  const rows = await prisma.workspaceMember.findMany({
    where: { workspaceId: { in: workspaces.map((w) => w.id) } },
    orderBy: { invitedAt: 'asc' },
  })
  const ids = Array.from(new Set(rows.map((r) => r.userId).filter(Boolean))) as string[]
  const profiles = ids.length
    ? await prisma.profile.findMany({ where: { userId: { in: ids } }, select: { userId: true, displayName: true } })
    : []
  const names = new Map(profiles.map((p) => [p.userId, p.displayName]))
  const byKey = new Map<string, AgencyMember>()
  for (const r of rows) {
    if (r.userId === user.id) continue
    const role = normalizeRole(r.role)
    if (role === 'admin') continue
    const key = r.userId ?? `e:${(r.email ?? r.id).toLowerCase()}`
    let m = byKey.get(key)
    if (!m) {
      m = { user_id: r.userId, email: r.email, display_name: r.userId ? names.get(r.userId) || null : null, job_title: r.jobTitle ?? null, pending: !r.acceptedAt, assignments: [] }
      byKey.set(key, m)
    }
    if (r.acceptedAt) m.pending = false
    m.assignments.push({ workspace_id: r.workspaceId, member_id: r.id, role })
  }
  return { workspaces, members: Array.from(byKey.values()) }
}

/** Replace a member's workspace access across the owner's workspaces. Empty list removes the member from the agency. */
export async function setAgencyMemberAccess(
  ctx: ApiCtx | null,
  userId: string,
  assignments: { workspaceId: string; role: WorkspaceRole }[],
): Promise<{ removedAll: boolean }> {
  const owner = (await requireUserCtx(ctx)).user
  if (userId === owner.id) throw new Error('Cannot change your own access')
  const owned = await prisma.workspace.findMany({ where: { ownerId: owner.id, deletedAt: null }, select: { id: true } })
  const ownedIds = new Set(owned.map((w) => w.id))
  const wanted = new Map<string, WorkspaceRole>()
  for (const a of assignments) {
    if (!ownedIds.has(a.workspaceId)) throw new Error('Forbidden')
    if (a.role !== 'manager' && a.role !== 'employee') throw new Error('Role must be manager or employee')
    wanted.set(a.workspaceId, a.role)
  }
  const target = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, email: true } })
  if (!target) throw new Error('Member not found')
  const existing = await prisma.workspaceMember.findMany({ where: { userId, workspaceId: { in: Array.from(ownedIds) } } })
  if (existing.length === 0) throw new Error('Member not found')
  const byWs = new Map(existing.map((e) => [e.workspaceId, e]))
  for (const [wsId, role] of wanted) {
    const row = byWs.get(wsId)
    if (row) {
      if (row.role !== role) await prisma.workspaceMember.update({ where: { id: row.id }, data: { role } })
    } else {
      await prisma.workspaceMember.create({
        data: { workspaceId: wsId, userId, email: target.email, role, invitedBy: owner.id, invitedAt: new Date(), acceptedAt: new Date() },
      })
    }
  }
  for (const row of existing) {
    if (!wanted.has(row.workspaceId)) await prisma.workspaceMember.delete({ where: { id: row.id } })
  }
  const removedAll = wanted.size === 0
  if (removedAll) await deleteOrphanedUser(userId)
  return { removedAll }
}

export async function resetAgencyMemberPassword(ctx: ApiCtx | null, userId: string, newPassword: string) {
  const { workspaces } = await getAgencyMembers(ctx)
  const ws = new Set(workspaces.map((w) => w.id))
  const row = await prisma.workspaceMember.findFirst({ where: { userId, workspaceId: { in: Array.from(ws) } } })
  if (!row) throw new Error('Member not found')
  return resetMemberPassword(ctx, row.workspaceId, row.id, newPassword)
}

export { allowedRolesForInvite }

export const membersHandlers: Record<string, Handler> = {
  getWorkspaceMembers: getWorkspaceMembers as unknown as Handler,
  getWorkspaceCaps: getWorkspaceCaps as unknown as Handler,
  updateMemberAccess: updateMemberAccess as unknown as Handler,
  getOwnedWorkspaces: getOwnedWorkspaces as unknown as Handler,
  getAgencyMembers: getAgencyMembers as unknown as Handler,
  setAgencyMemberAccess: setAgencyMemberAccess as unknown as Handler,
  resetAgencyMemberPassword: resetAgencyMemberPassword as unknown as Handler,
  createMember: createMember as unknown as Handler,
  resetMemberPassword: resetMemberPassword as unknown as Handler,
  inviteMember: inviteMember as unknown as Handler,
  assignManagerToWorkspace: assignManagerToWorkspace as unknown as Handler,
  getInviteContext: getInviteContext as unknown as Handler,
  acceptInvite: acceptInvite as unknown as Handler,
  removeMember: removeMember as unknown as Handler,
  changeMemberRole: changeMemberRole as unknown as Handler,
  getWorkspaceRole: getWorkspaceRole as unknown as Handler,
}

Object.assign(membersHandlers, {
  requireUser: (async (ctx: ApiCtx | null) => requireUserCtx(ctx)) as unknown as Handler,
  requireWorkspaceAccess: (async (ctx: ApiCtx | null, id: unknown, min: unknown) =>
    requireWorkspaceAccessCtx(ctx, id as string, (min ?? 'any') as Parameters<typeof requireWorkspaceAccessCtx>[2])) as unknown as Handler,
  requireWorkspaceOwner: (async (ctx: ApiCtx | null, id: unknown) =>
    requireWorkspaceOwnerCtx(ctx, id as string)) as unknown as Handler,
  requireContentOwner: (async (ctx: ApiCtx | null, id: unknown) =>
    requireContentOwnerCtx(ctx, id as string)) as unknown as Handler,
})
