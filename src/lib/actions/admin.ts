'use server'

import { revalidatePath } from 'next/cache'
import type { SupabaseClient } from '@supabase/supabase-js'
import { createAdminClient } from '@/lib/supabase/server'
import type { Plan, Profile } from '@/types'

export interface AdminUser {
  id: string
  email: string
  display_name: string | null
  avatar_url: string | null
  created_at: string
  last_login: string | null
  status: 'active' | 'inactive' | 'suspended'
  current_plan: string
  workspaces_count: number
  subscriptions: AdminSubscription[]
}

export interface AdminSubscription {
  id: string
  plan_id: string
  plan_name: string
  status: string
  started_at: string
  expires_at: string | null
  amount_egp: number | null
  payment_provider: string | null
}

export interface AdminWorkspace {
  id: string
  name: string
  created_at: string
  owner_id: string
}

export interface AdminStats {
  total_users: number
  active_subscribers: number
  total_revenue: number
  total_workspaces: number
}

interface SubscriptionRow {
  id: string
  user_id: string
  plan_id: string
  status: string
  started_at: string
  expires_at: string | null
  amount_egp: number | null
  payment_provider: string | null
  plans: { name: string } | null
}

async function getCurrentPlansByUser(supabase: SupabaseClient): Promise<Map<string, string>> {
  const newest = new Map<string, { plan: string; startedAt: string | null }>()
  let offset = 0

  for (;;) {
    const { data, error } = await supabase
      .from('subscriptions')
      .select('user_id, plans(name), started_at')
      .eq('status', 'active')
      .is('deleted_at', null)
      .range(offset, offset + 999)

    if (error || !data) break

    for (const sub of (data as unknown) as { user_id: string; plans: { name: string } | null; started_at: string | null }[]) {
      if (!sub.user_id) continue
      const plan = sub.plans?.name || 'free'
      const startedAt = sub.started_at
      const current = newest.get(sub.user_id)
      if (!current || (startedAt && (!current.startedAt || startedAt > current.startedAt))) {
        newest.set(sub.user_id, { plan, startedAt })
      }
    }

    if (data.length < 1000) break
    offset += 1000
  }

  const result = new Map<string, string>()
  for (const [userId, value] of newest) {
    result.set(userId, value.plan)
  }
  return result
}

async function getSubscriptionsForUsers(
  supabase: SupabaseClient,
  userIds: string[]
): Promise<SubscriptionRow[]> {
  const all: SubscriptionRow[] = []
  let offset = 0

  for (;;) {
    const { data, error } = await supabase
      .from('subscriptions')
      .select('*, plans(name)')
      .in('user_id', userIds)
      .order('started_at', { ascending: false })
      .range(offset, offset + 999)

    if (error || !data) break

    all.push(...(data as unknown as SubscriptionRow[]))

    if (data.length < 1000) break
    offset += 1000
  }

  return all
}

export async function getAdminStats(): Promise<AdminStats> {
  const supabase = createAdminClient()

  const [usersRes, paymentsRes, workspacesRes] = await Promise.all([
    supabase.auth.admin.listUsers({ page: 1, perPage: 1 }),
    supabase
      .from('payments')
      .select('amount_egp')
      .eq('status', 'completed'),
    supabase.from('workspaces').select('*', { count: 'exact', head: true }).is('deleted_at', null),
  ])

  const totalUsers = (usersRes.data as { total?: number } | null)?.total || 0

  const currentPlans = await getCurrentPlansByUser(supabase)
  const activeSubscriberCount = [...currentPlans.values()].filter((plan) => plan !== 'free').length

  const revenueData = (paymentsRes.data as { amount_egp: number }[]) || []
  const totalRevenue = revenueData.reduce((sum, p) => sum + (p.amount_egp || 0), 0)

  const totalWorkspaces = workspacesRes.count || 0

  return {
    total_users: totalUsers,
    active_subscribers: activeSubscriberCount,
    total_revenue: totalRevenue,
    total_workspaces: totalWorkspaces,
  }
}

export async function getAdminUsers(
  page: number = 1,
  limit: number = 20,
  search?: string,
  planFilter?: string
): Promise<{ users: AdminUser[]; total: number; totalPages: number }> {
  const supabase = createAdminClient()

  const { data: usersRes } = await supabase.auth.admin.listUsers({ page: 1, perPage: 1000 })
  const allUsers = (usersRes?.users || [])
  const total = (usersRes as { total?: number } | null)?.total || allUsers.length

  const currentPlans = new Map<string, string>()
  if (allUsers.length > 0 && (search || planFilter)) {
    const plans = await getCurrentPlansByUser(supabase)
    for (const [userId, plan] of plans) {
      currentPlans.set(userId, plan)
    }
  }

  let filtered = allUsers
  if (search) {
    const needle = search.toLowerCase()
    filtered = filtered.filter((u) => {
      const meta = u.user_metadata || {}
      const display = typeof meta.display_name === 'string' ? meta.display_name : ''
      return (
        (u.email || '').toLowerCase().includes(needle) ||
        display.toLowerCase().includes(needle)
      )
    })
  }
  if (planFilter) {
    filtered = filtered.filter((u) => (currentPlans.get(u.id) || 'free') === planFilter)
  }

  const totalPages = Math.ceil(filtered.length / limit)
  const offset = (page - 1) * limit
  const pageUsers = filtered.slice(offset, offset + limit)

  const users: AdminUser[] = []
  const userIds = pageUsers.map((u) => u.id)

  if (userIds.length > 0) {
    const [subscriptions, workspacesRes, profilesRes] = await Promise.all([
      getSubscriptionsForUsers(supabase, userIds),
      supabase
        .from('workspaces')
        .select('id, name, owner_id, created_at')
        .in('owner_id', userIds)
        .is('deleted_at', null),
      supabase
        .from('profiles')
        .select('*')
        .in('id', userIds),
    ])

    const workspaces = workspacesRes.data as AdminWorkspace[] || []
    const profiles = profilesRes.data as Profile[] || []

    const workspacesByUser = new Map<string, AdminWorkspace[]>()
    for (const ws of workspaces) {
      if (!workspacesByUser.has(ws.owner_id)) {
        workspacesByUser.set(ws.owner_id, [])
      }
      workspacesByUser.get(ws.owner_id)!.push(ws)
    }

    const subscriptionsByUser = new Map<string, AdminSubscription[]>()
    for (const sub of subscriptions) {
      if (!subscriptionsByUser.has(sub.user_id)) {
        subscriptionsByUser.set(sub.user_id, [])
      }
      subscriptionsByUser.get(sub.user_id)!.push({
        id: sub.id,
        plan_id: sub.plan_id,
        plan_name: sub.plans?.name || 'Unknown',
        status: sub.status,
        started_at: sub.started_at,
        expires_at: sub.expires_at,
        amount_egp: sub.amount_egp,
        payment_provider: sub.payment_provider,
      })
    }

    const profilesByUser = new Map<string, Profile>()
    for (const profile of profiles) {
      profilesByUser.set(profile.id, profile)
    }

    for (const userData of pageUsers) {
      const userId = userData.id
      const userMetadata = userData.user_metadata || {}
      const profile = profilesByUser.get(userId)
      const userSubscriptions = subscriptionsByUser.get(userId) || []
      const userWorkspaces = workspacesByUser.get(userId) || []

      const currentPlan = userSubscriptions.find((s) => s.status === 'active')?.plan_name || 'free'
      const activeSubscription = userSubscriptions.find((s) => s.status === 'active')

      users.push({
        id: userId,
        email: userData.email || '',
        display_name: profile?.display_name || userMetadata.display_name || (userData.email || '').split('@')[0],
        avatar_url: profile?.avatar_url || userMetadata.avatar_url || null,
        created_at: userData.created_at,
        last_login: userData.last_sign_in_at || null,
        status: activeSubscription ? 'active' : 'inactive',
        current_plan: currentPlan,
        workspaces_count: userWorkspaces.length,
        subscriptions: userSubscriptions,
      })
    }
  }

  return { users, total, totalPages }
}

export async function getUserDetails(userId: string): Promise<AdminUser | null> {
  const supabase = createAdminClient()

  const { data: userData } = await supabase.auth.admin.getUserById(userId)

  if (!userData?.user) return null
  const authUser = userData.user

  const [subscriptions, workspacesRes, profilesRes] = await Promise.all([
    getSubscriptionsForUsers(supabase, [userId]),
    supabase
      .from('workspaces')
      .select('id, name, owner_id, created_at')
      .eq('owner_id', userId)
      .is('deleted_at', null),
    supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle(),
  ])

  const workspaces = workspacesRes.data as AdminWorkspace[] || []
  const profile = profilesRes.data as Profile | null

  const userMetadata = authUser.user_metadata || {}
  const currentPlan = subscriptions.find((s) => s.status === 'active')?.plans?.name || 'free'
  const activeSubscription = subscriptions.find((s) => s.status === 'active')

  return {
    id: authUser.id,
    email: authUser.email || '',
    display_name: profile?.display_name || userMetadata.display_name || (authUser.email || '').split('@')[0],
    avatar_url: profile?.avatar_url || userMetadata.avatar_url || null,
    created_at: authUser.created_at,
    last_login: authUser.last_sign_in_at || null,
    status: activeSubscription ? 'active' : 'inactive',
    current_plan: currentPlan,
    workspaces_count: workspaces.length,
    subscriptions: subscriptions.map((sub) => ({
      id: sub.id,
      plan_id: sub.plan_id,
      plan_name: sub.plans?.name || 'Unknown',
      status: sub.status,
      started_at: sub.started_at,
      expires_at: sub.expires_at,
      amount_egp: sub.amount_egp,
      payment_provider: sub.payment_provider,
    })),
  }
}

export async function getAllPlans(): Promise<Plan[]> {
  const supabase = createAdminClient()

  const { data } = await supabase
    .from('plans')
    .select('*')
    .eq('is_active', true)
    .is('deleted_at', null)
    .order('sort_order', { ascending: true })

  return (data as Plan[]) || []
}

export async function getUserWorkspaces(userId: string): Promise<AdminWorkspace[]> {
  const supabase = createAdminClient()

  const { data } = await supabase
    .from('workspaces')
    .select('id, name, created_at, owner_id')
    .eq('owner_id', userId)
    .is('deleted_at', null)
    .order('started_at', { ascending: false })

  return (data as AdminWorkspace[]) || []
}

export async function updateUserPlan(userId: string, planId: string): Promise<{ error?: string }> {
  const supabase = createAdminClient()

  const { data: currentSubs } = await supabase
    .from('subscriptions')
    .select('id')
    .eq('user_id', userId)
    .eq('status', 'active')
    .is('deleted_at', null)
    .order('started_at', { ascending: false })
    .limit(1)

  const currentSub = currentSubs?.[0] || null

  if (currentSub) {
    const { error } = await supabase
      .from('subscriptions')
      .update({ plan_id: planId })
      .eq('id', currentSub.id)

    if (error) return { error: error.message }

    const { error: retireError } = await supabase
      .from('subscriptions')
      .update({ deleted_at: new Date().toISOString() })
      .eq('user_id', userId)
      .eq('status', 'active')
      .is('deleted_at', null)
      .neq('id', currentSub.id)

    if (retireError) return { error: retireError.message }
  } else {
    const now = new Date().toISOString()
    const { error } = await supabase.from('subscriptions').insert({
      user_id: userId,
      plan_id: planId,
      status: 'active',
      started_at: now,
    })

    if (error) return { error: error.message }
  }

  revalidatePath('/admin')
  return {}
}

export async function updateUserInfo(
  userId: string,
  displayName: string,
  email: string
): Promise<{ error?: string }> {
  const supabase = createAdminClient()

  const { error: profileError } = await supabase
    .from('profiles')
    .upsert({
      id: userId,
      display_name: displayName,
    })
    .eq('id', userId)

  if (profileError) return { error: profileError.message }

  const { error: authError } = await supabase.auth.admin.updateUserById(userId, {
    email,
  })

  if (authError) return { error: authError.message }

  revalidatePath('/admin')
  return {}
}

export async function deleteUser(userId: string): Promise<{ error?: string }> {
  const supabase = createAdminClient()

  const { error } = await supabase.auth.admin.deleteUser(userId)

  if (error) return { error: error.message }

  revalidatePath('/admin')
  return {}
}

export async function isAdminUser(userId: string): Promise<boolean> {
  const supabase = createAdminClient()

  const { data: profile } = await supabase
    .from('profiles')
    .select('is_admin')
    .eq('id', userId)
    .maybeSingle()

  if (profile?.is_admin) return true

  const { data: user } = await supabase.auth.admin.getUserById(userId)
  
  if (user?.user?.user_metadata?.is_admin) return true
  
  return false
}
