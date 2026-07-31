'use server'

import { revalidatePath } from 'next/cache'
import { getClient, requirePlatformAdmin } from './admin-workspaces'
import { AuditService } from '@/lib/services/AuditService'
import type { Plan } from '@/types'

export interface PlanListParams {
  search?: string
  status?: string
  sort?: string
  order?: string
  page?: number
  pageSize?: number
}

export interface PlanListRow {
  id: string
  name: string
  price_egp: number
  is_active: boolean
  trial_days: number
  sort_order: number
  subscriber_count: number
  created_at: string
  total_count: number
}

export async function getPlansList(
  params: PlanListParams = {},
): Promise<{ data: PlanListRow[]; total: number }> {
  const supabase = await getClient()
  let isAdmin = false
  try {
    const { data } = await supabase.rpc('is_platform_admin')
    isAdmin = data ?? false
  } catch (e) {
    console.error('[admin-plans] is_platform_admin check failed:', e)
  }
  if (!isAdmin) return { data: [], total: 0 }

  const page = params.page || 1
  const pageSize = params.pageSize || 20
  const offset = (page - 1) * pageSize

  let query = supabase
    .from('plans')
    .select('*', { count: 'exact' })

  if (params.search) {
    query = query.ilike('name', `%${params.search}%`)
  }

  if (params.status === 'active') {
    query = query.is('deleted_at', null).eq('is_active', true)
  } else if (params.status === 'archived') {
    query = query.not('deleted_at', 'is', null)
  }

  const sort = params.sort || 'sort_order'
  const order = params.order || 'asc'
  query = query.order(sort, { ascending: order === 'asc' })
  query = query.range(offset, offset + pageSize - 1)

  const { data, error, count } = await query

  if (error) throw new Error(error.message)

  const planIds = (data || []).map((p: any) => p.id)
  let subCounts = new Map<string, number>()
  if (planIds.length > 0) {
    const { data: subs } = await supabase
      .from('subscriptions')
      .select('plan_id')
      .in('plan_id', planIds)
    for (const s of subs || []) {
      subCounts.set(s.plan_id, (subCounts.get(s.plan_id) || 0) + 1)
    }
  }

  const rows: PlanListRow[] = (data || []).map((p: any) => ({
    id: p.id,
    name: p.name,
    price_egp: p.price_egp,
    is_active: p.is_active && !p.deleted_at,
    trial_days: p.trial_days ?? 0,
    sort_order: p.sort_order ?? 0,
    subscriber_count: subCounts.get(p.id) ?? 0,
    created_at: p.created_at,
    total_count: count || 0,
  }))

  return { data: rows, total: count || 0 }
}

export async function getPlanDetail(id: string) {
  const { supabase } = await requirePlatformAdmin()

  const { data: plan, error } = await supabase
    .from('plans')
    .select('*')
    .eq('id', id)
    .single()

  if (error) throw new Error(error.message)

  const { data: features } = await supabase
    .from('plan_features')
    .select('*')
    .eq('plan_id', id)

  const { count: subscriberCount } = await supabase
    .from('subscriptions')
    .select('*', { count: 'exact', head: true })
    .eq('plan_id', id)
    .in('status', ['active', 'trial'])

  return { ...plan, features: features || [], subscriber_count: subscriberCount || 0 }
}

export async function createPlan(data: {
  name: string
  price_egp: number
  is_active: boolean
  trial_days: number
  sort_order: number
  features: Record<string, unknown>
}) {
  const { supabase, user } = await requirePlatformAdmin()

  if (!data.name || data.name.trim().length === 0) throw new Error('Plan name is required')
  if (data.price_egp < 0) throw new Error('Price must be >= 0')

  const { data: plan, error } = await supabase
    .from('plans')
    .insert({
      name: data.name.trim().toLowerCase(),
      price_egp: data.price_egp,
      is_active: data.is_active,
      trial_days: data.trial_days,
      sort_order: data.sort_order,
      created_by: user.id,
    })
    .select()
    .single()

  if (error) throw new Error(error.message)

  const featureEntries = Object.entries(data.features || {})
  if (featureEntries.length > 0) {
    const { error: featError } = await supabase
      .from('plan_features')
      .insert(
        featureEntries.map(([key, value]) => ({
          plan_id: plan.id,
          feature_key: key,
          feature_value: JSON.parse(JSON.stringify(value)),
        })),
      )

    if (featError) throw new Error(featError.message)
  }

  AuditService.log(supabase, 'create_plan', 'plan', plan.id, { name: data.name, price_egp: data.price_egp }, user.id)

  revalidateOwnerPlans()
  return plan
}

export async function updatePlan(id: string, data: {
  name?: string
  price_egp?: number
  is_active?: boolean
  trial_days?: number
  sort_order?: number
}) {
  const { supabase, user } = await requirePlatformAdmin()

  const updates: Record<string, unknown> = { updated_by: user.id }

  if (data.name !== undefined) updates.name = data.name.trim().toLowerCase()
  if (data.price_egp !== undefined) updates.price_egp = data.price_egp
  if (data.is_active !== undefined) updates.is_active = data.is_active
  if (data.trial_days !== undefined) updates.trial_days = data.trial_days
  if (data.sort_order !== undefined) updates.sort_order = data.sort_order

  const { error } = await supabase
    .from('plans')
    .update(updates)
    .eq('id', id)

  if (error) throw new Error(error.message)

  AuditService.log(supabase, 'update_plan', 'plan', id, { updates }, user.id)

  revalidateOwnerPlans()
}

export async function updatePlanFeature(planId: string, featureKey: string, featureValue: unknown) {
  const { supabase } = await requirePlatformAdmin()

  const { error } = await supabase
    .from('plan_features')
    .upsert({
      plan_id: planId,
      feature_key: featureKey,
      feature_value: JSON.parse(JSON.stringify(featureValue)),
    }, { onConflict: 'plan_id,feature_key' })

  if (error) throw new Error(error.message)

  revalidateOwnerPlans()
}

export async function archivePlan(id: string) {
  const { supabase, user } = await requirePlatformAdmin()

  const { error } = await supabase
    .from('plans')
    .update({ deleted_at: new Date().toISOString(), deleted_by: user.id, is_active: false })
    .eq('id', id)

  if (error) throw new Error(error.message)

  AuditService.log(supabase, 'archive_plan', 'plan', id, {}, user.id)

  revalidateOwnerPlans()
}

export async function restorePlan(id: string) {
  const { supabase, user } = await requirePlatformAdmin()

  const { error } = await supabase
    .from('plans')
    .update({ deleted_at: null, deleted_by: null })
    .eq('id', id)

  if (error) throw new Error(error.message)

  AuditService.log(supabase, 'restore_plan', 'plan', id, {}, user.id)

  revalidateOwnerPlans()
}

export async function getPlansForFilter(): Promise<string[]> {
  const supabase = await getClient()
  try {
    const { data } = await supabase
      .from('plans')
      .select('name')
      .is('deleted_at', null)
      .eq('is_active', true)
      .order('sort_order')
    return (data || []).map((p: { name: string }) => p.name)
  } catch (e) {
    console.error('[admin-plans] getPlansForFilter:', e)
    return ['free', 'starter', 'pro']
  }
}

function revalidateOwnerPlans() {
  revalidatePath('/owner/plans')
}
