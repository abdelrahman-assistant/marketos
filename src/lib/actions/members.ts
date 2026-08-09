'use server'

import { revalidatePath } from 'next/cache'
import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/server'
import { getSiteUrl } from '@/lib/urls'
import { hasPermission, allowedRolesForInvite, LEGACY_ROLE_MAP } from '@/lib/permissions'
import { isWorkspaceRole, type WorkspaceRole, type Capability } from '@/types/roles'

export type WorkspaceMember = {
  id: string
  workspace_id: string
  user_id: string | null
  email: string | null
  role: WorkspaceRole
  invited_by: string | null
  invite_token: string | null
  invited_at: string
  accepted_at: string | null
}

export type Role = WorkspaceRole
export type RoleCapability = Capability

type MinRole = WorkspaceRole | 'viewer' | 'editor' | 'owner' | 'any'

function normalizeRole(value: string | null | undefined): WorkspaceRole {
  if (isWorkspaceRole(value)) return value
  return LEGACY_ROLE_MAP[value ?? ''] ?? 'employee'
}

export async function requireUser() {
  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')
  return { supabase, user }
}

export async function requireWorkspaceAccess(workspaceId: string, minRole: MinRole = 'any') {
  const { supabase, user } = await requireUser()

  const { data: workspace } = await supabase
    .from('workspaces')
    .select('owner_id')
    .eq('id', workspaceId)
    .single()

  if (!workspace) throw new Error('Workspace not found')

  if (workspace.owner_id === user.id) {
    return { supabase, user, role: 'admin' as WorkspaceRole, workspaceId, ownerId: workspace.owner_id }
  }

  const { data: member } = await supabase
    .from('workspace_members')
    .select('role, accepted_at')
    .eq('workspace_id', workspaceId)
    .eq('user_id', user.id)
    .maybeSingle()

  if (!member || !member.accepted_at) throw new Error('Forbidden')

  const role = normalizeRole(member.role)
  const min = minRole === 'any' || minRole === 'viewer' || minRole === 'employee' ? 'employee' : normalizeRole(minRole)
  if (roleLevel(role) < roleLevel(min)) {
    throw new Error('Forbidden')
  }

  return { supabase, user, role, workspaceId, ownerId: workspace.owner_id }
}

function roleLevel(role: WorkspaceRole): number {
  return { admin: 3, manager: 2, employee: 1 }[role]
}

export async function requireWorkspaceOwner(workspaceId: string) {
  return requireWorkspaceAccess(workspaceId, 'manager')
}

export async function requireContentOwner(contentId: string) {
  const { supabase, user } = await requireUser()
  const { data: content } = await supabase
    .from('content')
    .select('id, workspace_id')
    .eq('id', contentId)
    .single()
  if (!content) throw new Error('Content not found')
  await requireWorkspaceAccess(content.workspace_id, 'manager')
  return { supabase, user, content }
}

export async function getWorkspaceMembers(workspaceId: string) {
  const { supabase, role } = await requireWorkspaceAccess(workspaceId, 'any')

  const { data: members, error } = await supabase
    .from('workspace_members')
    .select('*')
    .eq('workspace_id', workspaceId)
    .order('invited_at', { ascending: true })

  if (error) throw new Error(error.message)

  const { data: profiles } = await supabase
    .from('profiles')
    .select('id, display_name, avatar_url')

  const profileMap = new Map((profiles || []).map((p) => [p.id, p]))

  const canSeeInvitedBy = hasPermission(role, 'members:view-invited-by')

  return (members || []).map((m) => ({
    ...m,
    role: normalizeRole(m.role),
    invited_by: canSeeInvitedBy ? m.invited_by : null,
    display_name: m.user_id ? profileMap.get(m.user_id)?.display_name || null : null,
    avatar_url: m.user_id ? profileMap.get(m.user_id)?.avatar_url || null : null,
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
// getInviteContext, acceptInvite, src/app/accept-invite) is PRESERVED for a
// future email-delivery integration (e.g. Resend). When email sending lands:
//   - wire inviteMember's invite_url / sentByEmail result into an email send,
//   - flip the primary Members UI back to invitation links,
//   - and remove the manual password step from createMember.
// Do NOT delete this code — acceptInvite/getInviteContext back the
// /accept-invite route, and workspace_members.invite_token is still used.
// ---------------------------------------------------------------------------

export type CreateMemberResult = { status: 'created' | 'existing' }

export async function createMember(
  workspaceId: string,
  input: { name: string; email: string; password: string; role: WorkspaceRole },
): Promise<CreateMemberResult> {
  const { supabase, user, role: callerRole } = await requireWorkspaceAccess(workspaceId, 'any')

  if (input.role === 'admin') throw new Error('You cannot create an Admin — the Admin is the workspace owner')
  if (input.role === 'manager' && !hasPermission(callerRole, 'members:invite:manager')) {
    throw new Error('Forbidden')
  }
  if (input.role === 'employee' && !hasPermission(callerRole, 'members:invite:employee')) {
    throw new Error('Forbidden')
  }

  const normalizedEmail = input.email.trim().toLowerCase()
  if (!normalizedEmail || !normalizedEmail.includes('@')) throw new Error('Valid email is required')
  if (!input.name.trim()) throw new Error('Name is required')
  if (!input.password || input.password.length < 6) throw new Error('Password must be at least 6 characters')

  const { data: existing } = await supabase
    .from('workspace_members')
    .select('id, email, user_id, accepted_at')
    .eq('workspace_id', workspaceId)
    .or(`email.eq.${normalizedEmail},user_id.eq.${normalizedEmail}`)
    .maybeSingle()

  if (existing) {
    if (existing.accepted_at) throw new Error('User is already a member of this workspace')
    throw new Error('An invitation has already been sent to this email')
  }

  const admin = createAdminClient()
  const displayName = input.name.trim()

  const { data: createdUser, error: createError } = await admin.auth.admin.createUser({
    email: normalizedEmail,
    password: input.password,
    email_confirm: true,
    user_metadata: { display_name: displayName },
  })

  let targetUserId: string | null = createdUser?.user?.id ?? null
  let status: CreateMemberResult['status'] = 'created'

  if (!targetUserId) {
    const alreadyRegistered =
      createError && (createError.code === 'user_already_exists' || /already been registered/i.test(createError.message))

    if (!alreadyRegistered) throw new Error(createError?.message || 'Failed to create the account')

    const existingUsers = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 })
    const match = (existingUsers.data.users || []).find((u) => u.email === normalizedEmail)
    if (!match) throw new Error('User already exists with this email, but could not be linked')

    targetUserId = match.id
    status = 'existing'
  }

  await admin.from('profiles').upsert({ id: targetUserId, display_name: displayName }, { onConflict: 'id' })

  const { error } = await admin.from('workspace_members').insert({
    workspace_id: workspaceId,
    user_id: targetUserId,
    email: normalizedEmail,
    role: input.role,
    invited_by: user.id,
    invited_at: new Date().toISOString(),
    accepted_at: new Date().toISOString(),
  })

  if (error) throw new Error(error.message)

  revalidatePath('/settings')
  return { status }
}

export async function resetMemberPassword(workspaceId: string, memberId: string, newPassword: string) {
  const { supabase, user, role } = await requireWorkspaceAccess(workspaceId, 'any')

  const { data: member } = await supabase
    .from('workspace_members')
    .select('user_id, role')
    .eq('id', memberId)
    .eq('workspace_id', workspaceId)
    .single()

  if (!member) throw new Error('Member not found')
  if (!member.user_id) throw new Error('This member does not have an account yet')
  if (member.user_id === user.id) throw new Error('Cannot reset your own password')
  if (newPassword.length < 6) throw new Error('Password must be at least 6 characters')

  const targetRole = normalizeRole(member.role)
  if (targetRole === 'admin') throw new Error('Cannot reset the workspace Admin password')

  const capability: Capability =
    targetRole === 'manager' ? 'members:remove:manager' : 'members:remove:employee'
  if (!hasPermission(role, capability)) throw new Error('Forbidden')

  const admin = createAdminClient()
  const { error } = await admin.auth.admin.updateUserById(member.user_id, { password: newPassword })
  if (error) throw new Error(error.message)

  revalidatePath('/settings')
}

export async function inviteMember(
  workspaceId: string,
  email: string,
  role: WorkspaceRole,
): Promise<InviteMemberResult> {
  const { supabase, user, role: callerRole } = await requireWorkspaceAccess(workspaceId, 'any')

  if (role === 'admin') throw new Error('You cannot invite an Admin')
  if (role === 'manager') {
    if (!hasPermission(callerRole, 'members:invite:manager')) throw new Error('Forbidden')
  } else {
    if (!hasPermission(callerRole, 'members:invite:employee')) throw new Error('Forbidden')
  }

  const normalizedEmail = email.trim().toLowerCase()
  if (!normalizedEmail || !normalizedEmail.includes('@')) throw new Error('Valid email is required')

  const { data: existing } = await supabase
    .from('workspace_members')
    .select('id, email, user_id, accepted_at')
    .eq('workspace_id', workspaceId)
    .or(`email.eq.${normalizedEmail},user_id.eq.${normalizedEmail}`)
    .maybeSingle()

  if (existing) {
    if (existing.accepted_at) throw new Error('User is already a member of this workspace')
    throw new Error('An invitation has already been sent to this email')
  }

  const admin = createAdminClient()

  const { error: inviteError } = await admin.auth.admin.inviteUserByEmail(normalizedEmail, {
    redirectTo: `${getSiteUrl()}/accept-invite`,
    data: { invited_by: user.id, invited_role: role },
  })

  const userAlreadyExists =
    inviteError && (inviteError.code === 'user_already_exists' || /already been registered/i.test(inviteError.message))

  if (inviteError && !userAlreadyExists) {
    throw new Error(inviteError.message)
  }

  const { data: invite, error } = await supabase
    .from('workspace_members')
    .insert({
      workspace_id: workspaceId,
      email: normalizedEmail,
      role,
      invited_by: user.id,
      invite_token: crypto.randomUUID(),
    })
    .select()
    .single()

  if (error) throw new Error(error.message)

  revalidatePath('/settings')

  if (userAlreadyExists) {
    const baseUrl = getSiteUrl()
    const inviteUrl = `${baseUrl}/accept-invite?token=${invite.invite_token}`
    return { sentByEmail: false, inviteUrl }
  }

  return { sentByEmail: true }
}

export async function assignManagerToWorkspace(workspaceId: string, email: string): Promise<InviteMemberResult> {
  const { role } = await requireWorkspaceAccess(workspaceId, 'any')
  if (!hasPermission(role, 'members:assign-manager')) throw new Error('Forbidden')
  return inviteMember(workspaceId, email, 'manager')
}

export interface InviteContext {
  workspaceId: string
  workspaceName: string
  role: WorkspaceRole
  email: string
}

export async function getInviteContext(token: string | null): Promise<InviteContext | null> {
  const { supabase, user } = await requireUser()

  const { data: invite } = await supabase
    .from('workspace_members')
    .select('*, workspaces!inner(name)')
    .order('invited_at', { ascending: true })
    .limit(1)
    .is('accepted_at', null)
    .eq('email', user.email)
    .maybeSingle()

  if (!invite || (token && invite.invite_token !== token)) {
    return null
  }

  if (invite.email && invite.email.toLowerCase() !== (user.email || '').toLowerCase()) {
    return null
  }

  return {
    workspaceId: invite.workspace_id,
    workspaceName: invite.workspaces?.name || 'a workspace',
    role: normalizeRole(invite.role),
    email: invite.email || user.email || '',
  }
}

export async function acceptInvite(token: string | null): Promise<{ workspaceId: string }> {
  const { supabase, user } = await requireUser()

  const query = supabase
    .from('workspace_members')
    .select('*')
    .order('invited_at', { ascending: true })

  if (token) {
    query.eq('invite_token', token)
  } else {
    query.eq('email', user.email).is('accepted_at', null)
  }

  const { data: invites, error: fetchError } = await query.limit(1)

  if (fetchError) throw new Error(fetchError.message)
  const invite = invites?.[0]
  if (!invite) throw new Error('Invite not found')
  if (invite.accepted_at) throw new Error('Invite has already been accepted')
  if (invite.user_id && invite.user_id !== user.id) throw new Error('This invite was sent to a different user')

  const userEmail = user.email
  if (invite.email && invite.email.toLowerCase() !== (userEmail || '').toLowerCase()) {
    throw new Error(`This invite was sent to ${invite.email}, but you are logged in as ${userEmail}`)
  }

  const { error: updateError } = await supabase
    .from('workspace_members')
    .update({ user_id: user.id, accepted_at: new Date().toISOString() })
    .eq('id', invite.id)

  if (updateError) throw new Error(updateError.message)

  revalidatePath('/', 'layout')
  return { workspaceId: invite.workspace_id }
}

export async function removeMember(workspaceId: string, memberId: string) {
  const { supabase, user, role } = await requireWorkspaceAccess(workspaceId, 'any')
  const { data: owner } = await supabase
    .from('workspaces')
    .select('owner_id')
    .eq('id', workspaceId)
    .single()

  const { data: member } = await supabase
    .from('workspace_members')
    .select('user_id, role')
    .eq('id', memberId)
    .eq('workspace_id', workspaceId)
    .single()

  if (!member) throw new Error('Member not found')
  if (member.user_id === owner?.owner_id) throw new Error('Cannot remove the workspace owner')
  if (member.user_id === user.id) throw new Error('Cannot remove yourself')

  const capability: Capability =
    normalizeRole(member.role) === 'manager' ? 'members:remove:manager' : 'members:remove:employee'

  if (!hasPermission(role, capability)) throw new Error('Forbidden')

  const { error } = await supabase
    .from('workspace_members')
    .delete()
    .eq('id', memberId)

  if (error) throw new Error(error.message)

  if (member.user_id && member.user_id !== owner?.owner_id && member.user_id !== user.id) {
    await deleteOrphanedUser(member.user_id)
  }

  revalidatePath('/settings')
}

async function deleteOrphanedUser(userId: string) {
  const admin = createAdminClient()

  const { data: remainingMemberships } = await admin
    .from('workspace_members')
    .select('id')
    .eq('user_id', userId)
    .limit(1)

  if (remainingMemberships?.length) return

  const { data: ownedWorkspaces } = await admin
    .from('workspaces')
    .select('id')
    .eq('owner_id', userId)
    .limit(1)

  if (ownedWorkspaces?.length) return

  try {
    await admin.from('profiles').delete().eq('id', userId)
    await admin.auth.admin.deleteUser(userId)
  } catch (err) {
    console.error('Failed to clean up removed user:', err)
  }
}

export async function changeMemberRole(workspaceId: string, memberId: string, newRole: WorkspaceRole) {
  const { supabase, user, role } = await requireWorkspaceAccess(workspaceId, 'any')

  if (!hasPermission(role, 'members:change-role')) throw new Error('Forbidden')
  if (newRole === 'admin') throw new Error('Cannot assign the Admin role')

  const { data: member } = await supabase
    .from('workspace_members')
    .select('role, user_id')
    .eq('id', memberId)
    .eq('workspace_id', workspaceId)
    .single()

  if (!member) throw new Error('Member not found')
  if (member.user_id === user.id) throw new Error('Cannot change your own role')

  const { data: owner } = await supabase
    .from('workspaces')
    .select('owner_id')
    .eq('id', workspaceId)
    .single()
  if (member.user_id === owner?.owner_id) throw new Error('Cannot change the workspace owner role')

  const { error } = await supabase
    .from('workspace_members')
    .update({ role: newRole })
    .eq('id', memberId)

  if (error) throw new Error(error.message)

  revalidatePath('/settings')
}

export async function getWorkspaceRole(workspaceId: string): Promise<WorkspaceRole | null> {
  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data: workspace } = await supabase
    .from('workspaces')
    .select('owner_id')
    .eq('id', workspaceId)
    .single()

  if (!workspace) return null
  if (workspace.owner_id === user.id) return 'admin'

  const { data: member } = await supabase
    .from('workspace_members')
    .select('role, accepted_at')
    .eq('workspace_id', workspaceId)
    .eq('user_id', user.id)
    .maybeSingle()

  if (!member || !member.accepted_at) return null
  return normalizeRole(member.role)
}

export { allowedRolesForInvite }