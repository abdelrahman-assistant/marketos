'use server'

import { cookies } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { AuditService } from '@/lib/services/AuditService'

export async function getClient() {
  const cookieStore = await cookies()
  return createClient(cookieStore)
}

export async function requirePlatformAdmin() {
  const supabase = await getClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  let isAdmin = false
  try {
    const { data } = await supabase.rpc('is_platform_admin')
    isAdmin = data ?? false
  } catch (e) {
    console.error('[admin-workspaces] is_platform_admin check failed:', e)
  }
  if (!isAdmin) throw new Error('Forbidden')

  return { supabase, user }
}

export interface WorkspaceListParams {
  search?: string
  status?: string
  plan?: string
  sort?: string
  order?: string
  page?: number
  pageSize?: number
}

export interface WorkspaceListRow {
  id: string
  name: string
  owner_email: string | null
  owner_name: string | null
  member_count: number
  content_count: number
  plan: string
  status: string
  created_at: string
  activity_at: string | null
  total_count: number
}

export async function getWorkspacesList(
  params: WorkspaceListParams = {},
): Promise<{ data: WorkspaceListRow[]; total: number }> {
  const supabase = await getClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { data: [], total: 0 }

  let isAdmin = false
  try {
    const { data } = await supabase.rpc('is_platform_admin')
    isAdmin = data ?? false
  } catch (e) {
    console.error('[admin-workspaces] getWorkspacesList admin check failed:', e)
  }
  if (!isAdmin) return { data: [], total: 0 }

  const { data, error } = await supabase.rpc('admin_get_workspaces_list', {
    p_search: params.search || '',
    p_status: params.status || 'all',
    p_plan: params.plan || 'all',
    p_sort: params.sort || 'created_at',
    p_order: params.order || 'desc',
    p_page: params.page || 1,
    p_page_size: params.pageSize || 20,
  })

  if (error) throw new Error(error.message)

  const rows: WorkspaceListRow[] = (data || []).map((r: Record<string, unknown>) => ({
    id: r.id as string,
    name: r.name as string,
    owner_email: (r.owner_email as string) || null,
    owner_name: (r.owner_name as string) || null,
    member_count: Number(r.member_count) || 1,
    content_count: Number(r.content_count) || 0,
    plan: (r.plan as string) || 'Free',
    status: (r.status as string) || 'active',
    created_at: r.created_at as string,
    activity_at: (r.activity_at as string) || null,
    total_count: Number(r.total_count) || 0,
  }))

  return { data: rows, total: rows.length > 0 ? rows[0].total_count : 0 }
}

export interface WorkspaceDetail {
  id: string
  name: string
  owner_id: string
  owner_email: string | null
  owner_name: string | null
  suspended_at: string | null
  deleted_at: string | null
  status: string
  created_at: string
  updated_at: string
  activity_at: string | null
  plan: string
  plan_price: number
  member_count: number
  content_count: number
  members: Array<{
    id: string
    user_id: string | null
    email: string | null
    role: string
    accepted: boolean
    invited_at: string
    accepted_at: string | null
  }>
  recent_content: Array<{
    id: string
    title: string | null
    status: string | null
    platform: string | null
    updated_at: string
    created_at: string
  }>
}

export async function getWorkspaceDetail(id: string): Promise<WorkspaceDetail | null> {
  const { supabase } = await requirePlatformAdmin()

  const { data, error } = await supabase.rpc('admin_get_workspace_detail', { p_id: id })
  if (error) throw new Error(error.message)

  return data as WorkspaceDetail | null
}

export async function createWorkspace(name: string, ownerEmail: string) {
  const { supabase, user } = await requirePlatformAdmin()

  if (!name || name.trim().length === 0) throw new Error('Workspace name is required')
  if (!ownerEmail || !ownerEmail.includes('@')) throw new Error('Valid owner email is required')

  const { data: ownerData, error: ownerError } = await supabase.rpc('admin_find_user_by_email', { p_email: ownerEmail })
  if (ownerError) throw new Error(ownerError.message)
  const owner = ownerData as { id: string } | null
  if (!owner) throw new Error('User with this email not found')

  const { data: ws, error } = await supabase.from('workspaces').insert({
    name: name.trim(),
    owner_id: owner.id,
  }).select().single()

  if (error) throw new Error(error.message)

  AuditService.log(supabase, 'create_workspace', 'workspace', ws?.id || null, { name: name.trim(), owner_email: ownerEmail }, user.id)

  revalidateOwnerWorkspaces()
}

export async function updateWorkspace(id: string, name: string) {
  const { supabase, user } = await requirePlatformAdmin()

  if (!name || name.trim().length === 0) throw new Error('Workspace name is required')

  const { error } = await supabase
    .from('workspaces')
    .update({ name: name.trim() })
    .eq('id', id)

  if (error) throw new Error(error.message)

  AuditService.log(supabase, 'update_workspace', 'workspace', id, { name: name.trim() }, user.id)

  revalidateOwnerWorkspaces()
}

export async function suspendWorkspace(id: string) {
  const { supabase, user } = await requirePlatformAdmin()

  const { error } = await supabase
    .from('workspaces')
    .update({ suspended_at: new Date().toISOString() })
    .eq('id', id)

  if (error) throw new Error(error.message)

  AuditService.log(supabase, 'suspend_workspace', 'workspace', id, {}, user.id)

  revalidateOwnerWorkspaces()
}

export async function restoreWorkspace(id: string) {
  const { supabase, user } = await requirePlatformAdmin()

  const { error } = await supabase
    .from('workspaces')
    .update({ suspended_at: null })
    .eq('id', id)

  if (error) throw new Error(error.message)

  AuditService.log(supabase, 'restore_workspace', 'workspace', id, {}, user.id)

  revalidateOwnerWorkspaces()
}

export async function archiveWorkspace(id: string) {
  const { supabase, user } = await requirePlatformAdmin()

  const { error } = await supabase
    .from('workspaces')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', id)

  if (error) throw new Error(error.message)

  AuditService.log(supabase, 'archive_workspace', 'workspace', id, {}, user.id)

  revalidateOwnerWorkspaces()
}

export async function restoreArchivedWorkspace(id: string) {
  const { supabase, user } = await requirePlatformAdmin()

  const { error } = await supabase
    .from('workspaces')
    .update({ deleted_at: null })
    .eq('id', id)

  if (error) throw new Error(error.message)

  AuditService.log(supabase, 'restore_archived_workspace', 'workspace', id, {}, user.id)

  revalidateOwnerWorkspaces()
}

export async function getPlansForFilter(): Promise<string[]> {
  try {
    const supabase = await getClient()
    const { data } = await supabase
      .from('plans')
      .select('name')
      .order('price_egp', { ascending: true })

    return (data || []).map((p) => p.name)
  } catch (e) {
    console.error('[admin-workspaces] getPlansForFilter:', e)
    return ['Free', 'Starter', 'Pro']
  }
}

async function revalidateOwnerWorkspaces() {
  revalidatePath('/owner/workspaces')
}

export { revalidateOwnerWorkspaces as revalidateWorkspaces }
