'use server'

import { cookies } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { createClient, createAdminClient } from '@/lib/supabase/server'
import { AuditService } from '@/lib/services/AuditService'

async function getClient() {
  const cookieStore = await cookies()
  return createClient(cookieStore)
}

async function requirePlatformAdmin() {
  const supabase = await getClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  let isAdmin = false
  try {
    const { data } = await supabase.rpc('is_platform_admin')
    isAdmin = data ?? false
  } catch (e) {
    console.error('[admin-users] is_platform_admin check failed:', e)
  }
  if (!isAdmin) throw new Error('Forbidden')

  return { supabase, user }
}

export interface UserListParams {
  search?: string
  plan?: string
  sort?: string
  order?: string
  page?: number
  pageSize?: number
}

export interface UserListRow {
  id: string
  email: string | null
  display_name: string | null
  workspace_count: number
  plan: string
  status: string
  created_at: string
  total_count: number
}

export async function getUsersList(
  params: UserListParams = {},
): Promise<{ data: UserListRow[]; total: number }> {
  const { supabase } = await requirePlatformAdmin()

  const { data, error } = await supabase.rpc('admin_get_users_list', {
    p_search: params.search || '',
    p_plan: params.plan || 'all',
    p_sort: params.sort || 'created_at',
    p_order: params.order || 'desc',
    p_page: params.page || 1,
    p_page_size: params.pageSize || 20,
  })

  if (error) throw new Error(error.message)

  const rows: UserListRow[] = (data || []).map((r: Record<string, unknown>) => ({
    id: r.id as string,
    email: (r.email as string) || null,
    display_name: (r.display_name as string) || null,
    workspace_count: Number(r.workspace_count) || 0,
    plan: (r.plan as string) || 'Free',
    status: (r.status as string) || 'active',
    created_at: r.created_at as string,
    total_count: Number(r.total_count) || 0,
  }))

  return { data: rows, total: rows.length > 0 ? rows[0].total_count : 0 }
}

export interface UserDetail {
  id: string
  email: string | null
  display_name: string | null
  phone: string | null
  suspended_at: string | null
  status: string
  created_at: string
  last_sign_in_at: string | null
  confirmed_at: string | null
  plan: string
  plan_price: number
  workspace_count: number
  workspaces: Array<{ id: string; name: string; status: string; created_at: string }>
}

export async function getUserDetail(id: string) {
  const { supabase } = await requirePlatformAdmin()

  const { data, error } = await supabase.rpc('admin_get_user_detail', { p_id: id })
  if (error) throw new Error(error.message)

  return data as UserDetail | null
}

export async function updateUser(id: string, displayName: string) {
  const { supabase, user } = await requirePlatformAdmin()

  if (!displayName || displayName.trim().length === 0) throw new Error('Display name is required')

  const { error } = await supabase.rpc('admin_update_user', {
    p_id: id,
    p_display_name: displayName.trim(),
  })

  if (error) throw new Error(error.message)

  AuditService.log(supabase, 'update_user', 'user', id, { display_name: displayName.trim() }, user.id)

  revalidateOwnerUsers()
}

export async function suspendUser(id: string) {
  const { supabase, user } = await requirePlatformAdmin()

  const { error } = await supabase.rpc('admin_suspend_user', { p_id: id })
  if (error) throw new Error(error.message)

  AuditService.log(supabase, 'suspend_user', 'user', id, {}, user.id)

  revalidateOwnerUsers()
}

export async function unsuspendUser(id: string) {
  const { supabase, user } = await requirePlatformAdmin()

  const { error } = await supabase.rpc('admin_unsuspend_user', { p_id: id })
  if (error) throw new Error(error.message)

  AuditService.log(supabase, 'unsuspend_user', 'user', id, {}, user.id)

  revalidateOwnerUsers()
}

export async function getPlansForFilter(): Promise<string[]> {
  const supabase = await getClient()
  try {
    const { data } = await supabase.from('plans').select('name').order('name')
    return (data || []).map((p: { name: string }) => p.name)
  } catch (e) {
    console.error('[admin-users] getPlansForFilter:', e)
    return ['Free', 'Starter', 'Pro']
  }
}

export interface PlanOption {
  id: string
  name: string
  price_egp: number
}

export async function getPlansForAdmin(): Promise<PlanOption[]> {
  const { supabase } = await requirePlatformAdmin()
  const { data, error } = await supabase
    .from('plans')
    .select('id, name, price_egp')
    .is('deleted_at', null)
    .eq('is_active', true)
    .order('sort_order', { ascending: true })
    .order('name', { ascending: true })

  if (error) throw new Error(error.message)
  const plans = (data || []) as PlanOption[]
  if (plans.length === 0) {
    console.log('No active plans found, falling back to defaults')
    return [
      { id: 'free', name: 'Free', price_egp: 0 },
      { id: 'starter', name: 'Starter', price_egp: 300 },
      { id: 'pro', name: 'Pro', price_egp: 600 },
    ]
  }
  return plans
}

export async function updateUserPlan(userId: string, planId: string) {
  const { supabase, user } = await requirePlatformAdmin()

  if (!planId) throw new Error('Plan is required')

  const admin = createAdminClient()

  const { data: existing, error: existingErr } = await admin
    .from('subscriptions')
    .select('id, plan_id')
    .eq('user_id', userId)
    .eq('status', 'active')
    .is('deleted_at', null)
    .order('started_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (existingErr) throw new Error(existingErr.message)

  if (existing) {
    const { error: updateErr } = await admin
      .from('subscriptions')
      .update({ plan_id: planId })
      .eq('id', existing.id)

    if (updateErr) throw new Error(updateErr.message)
  } else {
    const { error: insertErr } = await admin
      .from('subscriptions')
      .insert({
        user_id: userId,
        plan_id: planId,
        status: 'active',
        started_at: new Date().toISOString(),
      })

    if (insertErr) throw new Error(insertErr.message)
  }

  AuditService.log(supabase, 'change_user_plan', 'user', userId, { plan_id: planId }, user.id)

  revalidateOwnerUsers()
}

async function revalidateOwnerUsers() {
  revalidatePath('/owner/users')
}
