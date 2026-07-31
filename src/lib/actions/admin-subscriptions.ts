'use server'

import { revalidatePath } from 'next/cache'
import { getClient, requirePlatformAdmin } from './admin-workspaces'
import { AuditService } from '@/lib/services/AuditService'

export interface SubscriptionListRow {
  id: string
  user_id: string
  user_email: string | null
  plan_id: string
  plan_name: string
  status: string
  amount_egp: number | null
  started_at: string
  expires_at: string | null
  trial_ends_at: string | null
  total_count: number
}

export async function getSubscriptionsList(params: {
  search?: string
  plan?: string
  status?: string
  sort?: string
  order?: string
  page?: number
  pageSize?: number
} = {}): Promise<{ data: SubscriptionListRow[]; total: number }> {
  const { supabase } = await requirePlatformAdmin()

  const page = params.page || 1
  const pageSize = params.pageSize || 20

  let query = supabase
    .from('subscriptions')
    .select(`
      id, user_id, plan_id, status, amount_egp,
      started_at, expires_at, trial_ends_at,
      plans!inner ( name )
    `, { count: 'exact' })
    .is('deleted_at', null)

  if (params.search) {
    query = query.ilike('plans.name', `%${params.search}%`)
  }

  if (params.plan && params.plan !== 'all') {
    query = query.eq('plans.name', params.plan.toLowerCase())
  }

  if (params.status && params.status !== 'all') {
    query = query.eq('status', params.status)
  }

  const sortMap: Record<string, string> = {
    started_at: 'started_at',
    expires_at: 'expires_at',
    status: 'status',
  }
  const sortCol = sortMap[params.sort || 'started_at'] || 'started_at'
  const sortOrder = params.order === 'asc' ? { ascending: true } : { ascending: false }
  query = query.order(sortCol, sortOrder)

  const offset = (page - 1) * pageSize
  query = query.range(offset, offset + pageSize - 1)

  const { data, error, count } = await query

  if (error) throw new Error(error.message)

  const userIds = [...new Set((data || []).map((s: any) => s.user_id).filter(Boolean))] as string[]
  const emailMap = new Map<string, string>()
  if (userIds.length > 0) {
    const { data: profiles } = await supabase
      .from('user_profiles')
      .select('user_id, email')
      .in('user_id', userIds)

    for (const p of profiles || []) {
      if (p.email) emailMap.set(p.user_id, p.email)
    }

    for (const uid of userIds) {
      if (!emailMap.has(uid)) {
        try {
          const { data: userData } = await supabase.auth.admin.getUserById(uid)
          if (userData?.user?.email) emailMap.set(uid, userData.user.email)
        } catch {
          // fallback
        }
      }
    }
  }

  const rows: SubscriptionListRow[] = (data || []).map((s: any) => ({
    id: s.id,
    user_id: s.user_id,
    user_email: emailMap.get(s.user_id) || null,
    plan_id: s.plan_id,
    plan_name: s.plans?.name || 'Unknown',
    status: s.status,
    amount_egp: s.amount_egp,
    started_at: s.started_at,
    expires_at: s.expires_at,
    trial_ends_at: s.trial_ends_at,
    total_count: count || 0,
  }))

  return { data: rows, total: count || 0 }
}

export interface SubscriptionStats {
  total: number
  active: number
  trial: number
  canceled: number
  expired: number
}

export async function getSubscriptionStats(): Promise<SubscriptionStats> {
  const { supabase } = await requirePlatformAdmin()
  const statuses = ['active', 'trial', 'canceled', 'expired'] as const

  const [totalRes, ...statusResults] = await Promise.all([
    supabase.from('subscriptions').select('id', { count: 'exact', head: true }).is('deleted_at', null),
    ...statuses.map((status) =>
      supabase
        .from('subscriptions')
        .select('id', { count: 'exact', head: true })
        .is('deleted_at', null)
        .eq('status', status)
    ),
  ])

  if (totalRes.error) throw new Error(totalRes.error.message)
  for (const res of statusResults) {
    if (res.error) throw new Error(res.error.message)
  }

  const counts: SubscriptionStats = { total: totalRes.count ?? 0, active: 0, trial: 0, canceled: 0, expired: 0 }
  statuses.forEach((status, i) => {
    counts[status] = statusResults[i]?.count ?? 0
  })
  return counts
}

export interface SubscriptionDetail {
  id: string
  user_id: string
  user_email: string | null
  user_name: string | null
  plan_id: string
  plan_name: string
  plan_price: number
  status: string
  amount_egp: number | null
  started_at: string
  expires_at: string | null
  canceled_at: string | null
  trial_started_at: string | null
  trial_ends_at: string | null
  grace_period_ends_at: string | null
  created_at: string
  events: Array<{
    event_type: string
    from_status: string | null
    to_status: string | null
    created_at: string
  }>
}

export async function getSubscriptionDetail(id: string): Promise<SubscriptionDetail | null> {
  const { supabase } = await requirePlatformAdmin()

  const { data: sub, error } = await supabase
    .from('subscriptions')
    .select('*, plans(*)')
    .eq('id', id)
    .single()

  if (error) throw new Error(error.message)
  if (!sub) return null

  const { data: userData } = await supabase.auth.admin.getUserById(sub.user_id)

  const { data: events } = await supabase
    .from('subscription_events')
    .select('event_type, from_status, to_status, created_at')
    .eq('subscription_id', id)
    .order('created_at', { ascending: false })

  return {
    id: sub.id,
    user_id: sub.user_id,
    user_email: userData?.user?.email || null,
    user_name: userData?.user?.user_metadata?.display_name || null,
    plan_id: sub.plan_id,
    plan_name: sub.plans?.name || 'Unknown',
    plan_price: sub.plans?.price_egp || 0,
    status: sub.status,
    amount_egp: sub.amount_egp,
    started_at: sub.started_at,
    expires_at: sub.expires_at,
    canceled_at: sub.canceled_at,
    trial_started_at: sub.trial_started_at,
    trial_ends_at: sub.trial_ends_at,
    grace_period_ends_at: sub.grace_period_ends_at,
    created_at: sub.created_at,
    events: events || [],
  }
}

export async function adminChangePlan(subscriptionId: string, newPlanId: string, reason?: string) {
  const { supabase, user } = await requirePlatformAdmin()
  try {
    const { data: sub } = await supabase
      .from('subscriptions')
      .select('*, plans(name)')
      .eq('id', subscriptionId)
      .single()

    if (!sub) throw new Error('Subscription not found')

    const oldPlanId = sub.plan_id
    const oldStatus = sub.status

    const { error } = await supabase
      .from('subscriptions')
      .update({
        plan_id: newPlanId,
        updated_by: user.id,
      })
      .eq('id', subscriptionId)

    if (error) throw new Error(error.message)

    await supabase.from('subscription_events').insert({
      subscription_id: subscriptionId,
      event_type: 'plan_changed',
      from_status: oldStatus,
      to_status: oldStatus,
      from_plan_id: oldPlanId,
      to_plan_id: newPlanId,
      created_by: user.id,
      metadata: { reason: reason || 'admin_change' },
    })

    await AuditService.log(supabase, 'admin_change_plan', 'subscription', subscriptionId, { old_plan_id: oldPlanId, new_plan_id: newPlanId, reason: reason || 'admin_change' }, user.id)

    revalidateSubscriptionPages()
  } catch (e) {
    await AuditService.logError(supabase, 'admin_change_plan', 'subscription', subscriptionId, e, { new_plan_id: newPlanId }, user.id)
    throw e
  }
}

export async function adminCancelSubscription(subscriptionId: string, reason?: string) {
  const { supabase, user } = await requirePlatformAdmin()
  try {
    const { data: sub } = await supabase
      .from('subscriptions')
      .select('status')
      .eq('id', subscriptionId)
      .single()

    if (!sub) throw new Error('Subscription not found')

    const { error } = await supabase
      .from('subscriptions')
      .update({
        status: 'canceled',
        canceled_at: new Date().toISOString(),
        updated_by: user.id,
      })
      .eq('id', subscriptionId)

    if (error) throw new Error(error.message)

    await supabase.from('subscription_events').insert({
      subscription_id: subscriptionId,
      event_type: 'canceled',
      from_status: sub.status,
      to_status: 'canceled',
      created_by: user.id,
      metadata: { reason: reason || 'admin_canceled' },
    })

    await AuditService.log(supabase, 'admin_cancel_subscription', 'subscription', subscriptionId, { reason: reason || 'admin_canceled' }, user.id)

    revalidateSubscriptionPages()
  } catch (e) {
    await AuditService.logError(supabase, 'admin_cancel_subscription', 'subscription', subscriptionId, e, {}, user.id)
    throw e
  }
}

export async function adminReactivateSubscription(subscriptionId: string) {
  const { supabase, user } = await requirePlatformAdmin()
  try {
    const { data: sub } = await supabase
      .from('subscriptions')
      .select('status, plan_id')
      .eq('id', subscriptionId)
      .single()

    if (!sub) throw new Error('Subscription not found')

    const { error } = await supabase
      .from('subscriptions')
      .update({
        status: 'active',
        canceled_at: null,
        updated_by: user.id,
      })
      .eq('id', subscriptionId)

    if (error) throw new Error(error.message)

    await supabase.from('subscription_events').insert({
      subscription_id: subscriptionId,
      event_type: 'reactivated',
      from_status: sub.status,
      to_status: 'active',
      created_by: user.id,
    })

    await AuditService.log(supabase, 'admin_reactivate_subscription', 'subscription', subscriptionId, { previous_status: sub.status }, user.id)

    revalidateSubscriptionPages()
  } catch (e) {
    await AuditService.logError(supabase, 'admin_reactivate_subscription', 'subscription', subscriptionId, e, {}, user.id)
    throw e
  }
}

function revalidateSubscriptionPages() {
  revalidatePath('/owner/subscriptions')
  revalidatePath('/', 'layout')
}
