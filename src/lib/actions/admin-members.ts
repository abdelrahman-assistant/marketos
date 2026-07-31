'use server'

import { revalidatePath } from 'next/cache'
import { requirePlatformAdmin } from './admin-workspaces'
import { AuditService } from '@/lib/services/AuditService'
import type { WorkspaceMemberAdminRow, WorkspaceMemberAdminListParams, MemberRole } from '@/types/admin-members'

export async function getWorkspaceMembersList(
  params: WorkspaceMemberAdminListParams = {},
): Promise<{ data: WorkspaceMemberAdminRow[]; total: number }> {
  const { supabase } = await requirePlatformAdmin()

  const page = params.page || 1
  const pageSize = params.pageSize || 20
  const offset = (page - 1) * pageSize

  let query = supabase
    .from('workspace_members')
    .select(`
      id, workspace_id, user_id, email, role, invited_at, accepted_at,
      workspaces!inner ( name )
    `, { count: 'exact' })

  if (params.search) {
    query = query.or(
      `email.ilike.%${params.search}%,workspaces.name.ilike.%${params.search}%`,
    )
  }

  if (params.workspace_id) {
    query = query.eq('workspace_id', params.workspace_id)
  }

  if (params.role && params.role !== 'all') {
    query = query.eq('role', params.role)
  }

  if (params.status === 'accepted') {
    query = query.not('accepted_at', 'is', null)
  } else if (params.status === 'pending') {
    query = query.is('accepted_at', null)
  }

  const sort = params.sort || 'invited_at'
  const order = params.order || 'desc'
  query = query.order(sort, { ascending: order === 'asc' })
  query = query.range(offset, offset + pageSize - 1)

  const { data, error, count } = await query

  if (error) throw new Error(error.message)

  const rows = (data || []) as any[]

  const userIds = rows
    .map((r: any) => r.user_id)
    .filter(Boolean)

  let profileMap = new Map<string, { display_name: string | null }>()
  if (userIds.length > 0) {
    const { data: profiles } = await supabase
      .from('user_profiles')
      .select('user_id, display_name')
      .in('user_id', userIds)

    for (const p of profiles || []) {
      profileMap.set(p.user_id, { display_name: p.display_name })
    }
  }

  const result: WorkspaceMemberAdminRow[] = rows.map((r: any) => {
    const profile = r.user_id ? profileMap.get(r.user_id) : undefined
    return {
      id: r.id,
      workspace_id: r.workspace_id,
      workspace_name: r.workspaces?.name || null,
      user_id: r.user_id || null,
      email: r.email || null,
      display_name: profile?.display_name || null,
      role: r.role as MemberRole,
      invited_at: r.invited_at,
      accepted_at: r.accepted_at || null,
      total_count: count || 0,
    }
  })

  return { data: result, total: count || 0 }
}

export async function getWorkspaceMemberDetail(workspaceId: string, userId: string) {
  const { supabase } = await requirePlatformAdmin()

  const { data: member, error } = await supabase
    .from('workspace_members')
    .select('*, workspaces(name)')
    .eq('workspace_id', workspaceId)
    .eq('user_id', userId)
    .single()

  if (error) throw new Error(error.message)

  let displayName: string | null = null
  if (member.user_id) {
    const { data: profile } = await supabase
      .from('user_profiles')
      .select('display_name')
      .eq('user_id', member.user_id)
      .maybeSingle()

    displayName = profile?.display_name || null
  }

  return { ...member, display_name: displayName }
}

export async function updateWorkspaceMemberRole(workspaceId: string, userId: string, role: MemberRole) {
  const { supabase, user } = await requirePlatformAdmin()

  const { data: member } = await supabase
    .from('workspace_members')
    .select('role')
    .eq('workspace_id', workspaceId)
    .eq('user_id', userId)
    .single()

  if (!member) throw new Error('Member not found')
  if (member.role === 'owner' && role !== 'owner') {
    const { data: ws } = await supabase
      .from('workspaces')
      .select('owner_id')
      .eq('id', workspaceId)
      .single()

    if (ws && ws.owner_id === userId) {
      throw new Error('Cannot demote the workspace owner. Transfer ownership first.')
    }
  }

  const { error } = await supabase
    .from('workspace_members')
    .update({ role })
    .eq('workspace_id', workspaceId)
    .eq('user_id', userId)

  if (error) throw new Error(error.message)

  AuditService.log(supabase, 'update_member_role', 'workspace_member', null, {
    workspace_id: workspaceId, user_id: userId, new_role: role,
  }, user.id)

  revalidateOwnerMembers()
}

export async function transferWorkspaceOwnership(workspaceId: string, currentOwnerId: string, newOwnerId: string) {
  const { supabase, user } = await requirePlatformAdmin()
  try {
    const { data: ws } = await supabase
      .from('workspaces')
      .select('owner_id, name')
      .eq('id', workspaceId)
      .single()

    if (!ws) throw new Error('Workspace not found')
    if (ws.owner_id !== currentOwnerId) throw new Error('Current owner ID does not match')

    const { data: newOwnerMember } = await supabase
      .from('workspace_members')
      .select('id')
      .eq('workspace_id', workspaceId)
      .eq('user_id', newOwnerId)
      .maybeSingle()

    if (!newOwnerMember) throw new Error('New owner must be an existing member of the workspace')

    const { error: wsError } = await supabase
      .from('workspaces')
      .update({ owner_id: newOwnerId })
      .eq('id', workspaceId)

    if (wsError) throw new Error(wsError.message)

    await supabase
      .from('workspace_members')
      .update({ role: 'editor' })
      .eq('workspace_id', workspaceId)
      .eq('user_id', currentOwnerId)

    await supabase
      .from('workspace_members')
      .update({ role: 'owner' })
      .eq('workspace_id', workspaceId)
      .eq('user_id', newOwnerId)

    await AuditService.log(supabase, 'transfer_ownership', 'workspace', workspaceId, {
      from_user_id: currentOwnerId, to_user_id: newOwnerId, workspace_name: ws.name,
    }, user.id)

    revalidateOwnerMembers()
  } catch (e) {
    await AuditService.logError(supabase, 'transfer_ownership', 'workspace', workspaceId, e, {
      from_user_id: currentOwnerId, to_user_id: newOwnerId,
    }, user.id)
    throw e
  }
}

export async function getWorkspaceOwner(workspaceId: string): Promise<string> {
  const { supabase } = await requirePlatformAdmin()

  const { data: ws } = await supabase
    .from('workspaces')
    .select('owner_id')
    .eq('id', workspaceId)
    .single()

  if (!ws) throw new Error('Workspace not found')
  return ws.owner_id
}

export async function removeWorkspaceMember(workspaceId: string, userId: string) {
  const { supabase, user } = await requirePlatformAdmin()

  const { data: member } = await supabase
    .from('workspace_members')
    .select('role')
    .eq('workspace_id', workspaceId)
    .eq('user_id', userId)
    .single()

  if (!member) throw new Error('Member not found')
  if (member.role === 'owner') throw new Error('Cannot remove the workspace owner')

  const { error } = await supabase
    .from('workspace_members')
    .delete()
    .eq('workspace_id', workspaceId)
    .eq('user_id', userId)

  if (error) throw new Error(error.message)

  AuditService.log(supabase, 'remove_member', 'workspace_member', null, {
    workspace_id: workspaceId, user_id: userId,
  }, user.id)

  revalidateOwnerMembers()
}

export async function suspendWorkspaceMember(userId: string) {
  const { supabase, user } = await requirePlatformAdmin()

  const { error } = await supabase
    .from('user_profiles')
    .upsert({
      user_id: userId,
      suspended_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }, { onConflict: 'user_id' })

  if (error) throw new Error(error.message)

  AuditService.log(supabase, 'suspend_member', 'user', userId, {}, user.id)

  revalidateOwnerMembers()
}

export async function bulkChangeMemberRole(workspaceId: string, userIds: string[], role: MemberRole) {
  const { supabase, user } = await requirePlatformAdmin()

  const { data: members } = await supabase
    .from('workspace_members')
    .select('user_id, role')
    .eq('workspace_id', workspaceId)
    .in('user_id', userIds)

  const ownerIds = (members || []).filter((m) => m.role === 'owner').map((m) => m.user_id)
  if (ownerIds.length > 0) {
    throw new Error('Cannot change role of workspace owner(s). Transfer ownership first.')
  }

  const { error } = await supabase
    .from('workspace_members')
    .update({ role })
    .eq('workspace_id', workspaceId)
    .in('user_id', userIds)
    .neq('role', 'owner')

  if (error) throw new Error(error.message)

  AuditService.log(supabase, 'bulk_change_member_role', 'workspace_member', null, {
    workspace_id: workspaceId, user_ids: userIds, new_role: role,
  }, user.id)

  revalidateOwnerMembers()
}

export async function bulkRemoveMembers(workspaceId: string, userIds: string[]) {
  const { supabase, user } = await requirePlatformAdmin()

  const { data: members } = await supabase
    .from('workspace_members')
    .select('user_id, role')
    .eq('workspace_id', workspaceId)
    .in('user_id', userIds)

  const ownerIds = (members || []).filter((m) => m.role === 'owner').map((m) => m.user_id)
  if (ownerIds.length > 0) {
    throw new Error('Cannot remove workspace owner(s)')
  }

  const { error } = await supabase
    .from('workspace_members')
    .delete()
    .eq('workspace_id', workspaceId)
    .in('user_id', userIds)
    .neq('role', 'owner')

  if (error) throw new Error(error.message)

  AuditService.log(supabase, 'bulk_remove_members', 'workspace_member', null, {
    workspace_id: workspaceId, user_ids: userIds,
  }, user.id)

  revalidateOwnerMembers()
}

function revalidateOwnerMembers() {
  revalidatePath('/owner/members')
}
