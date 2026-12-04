'use server'

import { revalidatePath } from 'next/cache'
import { rpc } from '@/lib/api-client'
import { safe, type ActionResult } from '@/lib/action-result'
import type { WorkspaceRole } from '@/types/roles'
import type * as H from '@/api/handlers/members'

import type { InviteMemberResult, CreateMemberResult, OwnedWorkspace, InviteContext, AgencyMember } from '@/api/handlers/members'
export type { AgencyMember, WorkspaceMember, Role, RoleCapability, MinRole, MemberWithProfile, InviteMemberResult, CreateMemberResult, OwnedWorkspace, InviteContext } from '@/api/handlers/members'
type R<F> = F extends (...a: never[]) => Promise<infer T> ? T : never

export async function getWorkspaceMembers(workspaceId: string) {
  const result = await rpc<R<typeof H.getWorkspaceMembers>>('members', 'getWorkspaceMembers', workspaceId)
  return result
}

export async function getOwnedWorkspaces(): Promise<OwnedWorkspace[]> {
  const result = await rpc<R<typeof H.getOwnedWorkspaces>>('members', 'getOwnedWorkspaces')
  return result
}

export async function getAgencyMembers() {
  return rpc<R<typeof H.getAgencyMembers>>('members', 'getAgencyMembers')
}

export async function setAgencyMemberAccess(
  userId: string,
  assignments: { workspaceId: string; role: WorkspaceRole }[],
): Promise<ActionResult<R<typeof H.setAgencyMemberAccess>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.setAgencyMemberAccess>>('members', 'setAgencyMemberAccess', userId, assignments)
    revalidatePath('/workspace/members')
    revalidatePath('/', 'layout')
    return result
  })
}

export async function resetAgencyMemberPassword(userId: string, newPassword: string): Promise<ActionResult<R<typeof H.resetAgencyMemberPassword>>> {
  return safe(async () => rpc<R<typeof H.resetAgencyMemberPassword>>('members', 'resetAgencyMemberPassword', userId, newPassword))
}

export async function createMember(
  workspaceId: string,
  input: {
    name: string
    email: string
    password: string
    role: WorkspaceRole
    jobTitle?: string | null
    permissions?: string[]
    workspaceIds?: string[]
  },
): Promise<ActionResult<CreateMemberResult>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.createMember>>('members', 'createMember', workspaceId, input)
    revalidatePath('/settings')
    revalidatePath('/', 'layout')
    return result
  })
}

export async function resetMemberPassword(workspaceId: string, memberId: string, newPassword: string): Promise<ActionResult<R<typeof H.resetMemberPassword>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.resetMemberPassword>>('members', 'resetMemberPassword', workspaceId, memberId, newPassword)
    revalidatePath('/settings')
    return result
  })
}

export async function inviteMember(
  workspaceId: string,
  email: string,
  role: WorkspaceRole,
): Promise<ActionResult<InviteMemberResult>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.inviteMember>>('members', 'inviteMember', workspaceId, email, role)
    revalidatePath('/settings')
    return result
  })
}

export async function assignManagerToWorkspace(workspaceId: string, email: string): Promise<ActionResult<InviteMemberResult>> {
  return safe(() => rpc<R<typeof H.assignManagerToWorkspace>>('members', 'assignManagerToWorkspace', workspaceId, email))
}

export async function getInviteContext(token: string | null): Promise<InviteContext | null> {
  const result = await rpc<R<typeof H.getInviteContext>>('members', 'getInviteContext', token)
  return result
}

export async function acceptInvite(token: string | null): Promise<ActionResult<R<typeof H.acceptInvite>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.acceptInvite>>('members', 'acceptInvite', token)
    revalidatePath('/', 'layout')
    return result
  })
}

export async function removeMember(workspaceId: string, memberId: string): Promise<ActionResult<R<typeof H.removeMember>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.removeMember>>('members', 'removeMember', workspaceId, memberId)
    revalidatePath('/settings')
    return result
  })
}

export async function changeMemberRole(workspaceId: string, memberId: string, newRole: WorkspaceRole): Promise<ActionResult<R<typeof H.changeMemberRole>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.changeMemberRole>>('members', 'changeMemberRole', workspaceId, memberId, newRole)
    revalidatePath('/settings')
    return result
  })
}

export async function getWorkspaceCaps(workspaceId: string) {
  return rpc<R<typeof H.getWorkspaceCaps>>('members', 'getWorkspaceCaps', workspaceId)
}

export async function updateMemberAccess(
  workspaceId: string,
  memberId: string,
  input: { jobTitle?: string | null; permissions?: string[] },
): Promise<ActionResult<{ ok: boolean }>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.updateMemberAccess>>('members', 'updateMemberAccess', workspaceId, memberId, input)
    revalidatePath('/settings')
    revalidatePath('/', 'layout')
    return result
  })
}

export async function getWorkspaceRole(workspaceId: string): Promise<WorkspaceRole | null> {
  const result = await rpc<R<typeof H.getWorkspaceRole>>('members', 'getWorkspaceRole', workspaceId)
  return result
}


type MinRoleArg = 'admin' | 'manager' | 'employee' | 'viewer' | 'editor' | 'owner' | 'any'
type AccessResult = {
  user: { id: string; email: string; displayName: string | null; isAdmin: boolean }
  role: WorkspaceRole
  permissions: import('@/lib/member-permissions').MemberPermission[]
  workspaceId: string
  ownerId: string
}

export async function requireUser() {
  return rpc<{ user: AccessResult['user'] }>('members', 'requireUser')
}

export async function requireWorkspaceAccess(workspaceId: string, minRole: MinRoleArg = 'any') {
  return rpc<AccessResult>('members', 'requireWorkspaceAccess', workspaceId, minRole)
}

export async function requireWorkspaceOwner(workspaceId: string) {
  return rpc<AccessResult>('members', 'requireWorkspaceOwner', workspaceId)
}

export async function requireContentOwner(contentId: string) {
  return rpc<{ user: AccessResult['user']; content: { id: string; workspaceId: string } }>('members', 'requireContentOwner', contentId)
}
