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

  const needsFilter = Boolean(search || planFilter)

  // Server-side pagination for the plain list (correct for >1000 users).
  // When searching/filtering we must scan users, so we fetch a bounded batch
  // (Auth admin caps perPage at 1000) and filter client-side — documented limit.
  const perPage = needsFilter ? 1000 : limit
  const listPage = needsFilter ? 1 : page
  const { data: usersRes, error } = await supabase.auth.admin.listUsers({
    page: listPage,
    perPage,
  })
  if (error) throw error

  const allUsers = (usersRes?.users || [])
  const totalUsers = (usersRes as { total?: number } | null)?.total || allUsers.length

  const currentPlans = new Map<string, string>()
  if (needsFilter) {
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

  // For the filtered view, pagination reflects the matched subset; otherwise it
  // reflects the true total from Auth (works for >1000 users).
  const total = needsFilter ? filtered.length : totalUsers
  const totalPages = Math.max(1, Math.ceil(total / limit))
  const offset = (page - 1) * limit
  const pageUsers = needsFilter ? filtered.slice(offset, offset + limit) : allUsers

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
    .order('created_at', { ascending: false })

  return (data as AdminWorkspace[]) || []
}

export async function updateUserPlan(
  userId: string,
  planId: string,
  reason?: string,
  adminId?: string
): Promise<{ error?: string }> {
  const supabase = createAdminClient()

  const { data: currentSubs } = await supabase
    .from('subscriptions')
    .select('id, plan_id, plans(name)')
    .eq('user_id', userId)
    .eq('status', 'active')
    .is('deleted_at', null)
    .order('started_at', { ascending: false })
    .limit(1)

  const currentSub = currentSubs?.[0] || null
  const fromPlanName = ((currentSub?.plans as unknown) as { name: string } | null)?.name || 'free'
  const now = new Date().toISOString()

  if (currentSub) {
    const { error } = await supabase
      .from('subscriptions')
      .update({ plan_id: planId })
      .eq('id', currentSub.id)

    if (error) return { error: error.message }

    const { error: retireError } = await supabase
      .from('subscriptions')
      .update({ deleted_at: now })
      .eq('user_id', userId)
      .eq('status', 'active')
      .is('deleted_at', null)
      .neq('id', currentSub.id)

    if (retireError) return { error: retireError.message }

    await supabase.from('subscription_events').insert({
      subscription_id: currentSub.id,
      event_type: 'plan_changed',
      from_plan_id: currentSub.plan_id,
      to_plan_id: planId,
      metadata: { reason: reason ?? null, changed_by: adminId ?? null },
      created_by: adminId || userId,
      created_at: now,
    })
  } else {
    const { data: inserted, error } = await supabase
      .from('subscriptions')
      .insert({
        user_id: userId,
        plan_id: planId,
        status: 'active',
        started_at: now,
      })
      .select('id')
      .single()

    if (error) return { error: error.message }

    if (inserted?.id) {
      await supabase.from('subscription_events').insert({
        subscription_id: inserted.id,
        event_type: 'created',
        to_plan_id: planId,
        metadata: { reason: reason ?? null, changed_by: adminId ?? null },
        created_by: adminId || userId,
        created_at: now,
      })
    }
  }

  await logAudit({
    adminId,
    action: 'plan_change',
    targetType: 'user',
    targetUserId: userId,
    reason,
    metadata: { from_plan: fromPlanName, to_plan_id: planId },
  })

  revalidatePath('/admin')
  revalidatePath('/admin/analytics')
  return {}
}

interface AuditEntryInput {
  adminId?: string | null
  action: string
  targetType: string
  targetId?: string | null
  targetUserId?: string | null
  reason?: string | null
  metadata?: Record<string, unknown>
}

async function logAudit(input: AuditEntryInput): Promise<void> {
  try {
    const supabase = createAdminClient()
    await supabase.from('admin_audit_log').insert({
      admin_id: input.adminId || null,
      action: input.action,
      target_type: input.targetType,
      target_id: input.targetId || null,
      target_user_id: input.targetUserId || null,
      reason: input.reason ?? null,
      metadata: (input.metadata as never) || {},
      created_at: new Date().toISOString(),
    })
  } catch (error) {
    console.error('[admin] failed to write audit log:', error)
  }
}

export interface AdminAuditEntry {
  id: string
  admin_id: string | null
  action: string
  target_type: string
  target_user_id: string | null
  reason: string | null
  metadata: Record<string, unknown>
  created_at: string
}

export async function getAdminAuditLog(opts?: {
  targetUserId?: string
  action?: string
  limit?: number
}): Promise<AdminAuditEntry[]> {
  try {
    const supabase = createAdminClient()
    let query = supabase
      .from('admin_audit_log')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(opts?.limit || 50)

    if (opts?.targetUserId) query = query.eq('target_user_id', opts.targetUserId)
    if (opts?.action) query = query.eq('action', opts.action)

    const { data, error } = await query
    if (error || !data) return []
    return (data as unknown as AdminAuditEntry[]).map((row) => ({
      ...row,
      metadata: (row.metadata as Record<string, unknown>) || {},
    }))
  } catch (error) {
    console.error('[admin] failed to load audit log:', error)
    return []
  }
}

export interface AdminUserNote {
  id: string
  user_id: string
  admin_id: string | null
  note: string
  created_at: string
}

export async function getUserNotes(userId: string): Promise<AdminUserNote[]> {
  try {
    const supabase = createAdminClient()
    const { data, error } = await supabase
      .from('admin_user_notes')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(100)

    if (error || !data) return []
    return data as unknown as AdminUserNote[]
  } catch (error) {
    console.error('[admin] failed to load user notes:', error)
    return []
  }
}

export async function addUserNote(
  userId: string,
  note: string,
  adminId?: string
): Promise<{ error?: string }> {
  const trimmed = (note || '').trim()
  if (!trimmed) return { error: 'Note cannot be empty' }

  const supabase = createAdminClient()
  const { error } = await supabase.from('admin_user_notes').insert({
    user_id: userId,
    admin_id: adminId || null,
    note: trimmed,
    created_at: new Date().toISOString(),
  })
  if (error) return { error: error.message }

  await logAudit({
    adminId,
    action: 'note_added',
    targetType: 'user',
    targetUserId: userId,
    metadata: { note_length: trimmed.length },
  })

  revalidatePath('/admin')
  return {}
}

export async function updateUserInfo(
  userId: string,
  displayName: string,
  email: string
): Promise<{ error?: string }> {
  const supabase = createAdminClient()

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!email || !emailRegex.test(email)) {
    return { error: 'Invalid email address' }
  }

  const { error: profileError } = await supabase
    .from('profiles')
    .upsert({
      id: userId,
      display_name: displayName,
    })
    .eq('id', userId)

  if (profileError) return { error: profileError.message }

  // Keep auth user_metadata.display_name in sync so consumers that read
  // user_metadata (instead of the profiles table) stay consistent.
  const { error: authError } = await supabase.auth.admin.updateUserById(userId, {
    email,
    user_metadata: { display_name: displayName },
  })

  if (authError) return { error: authError.message }

  revalidatePath('/admin')
  return {}
}

export async function deleteUser(userId: string): Promise<{ error?: string }> {
  const supabase = createAdminClient()

  // Most app FKs are NO ACTION (only `profiles` cascades from auth.users and
  // `swot_cards.owner_id` sets null), so we must remove child rows explicitly in
  // dependency order BEFORE deleting the auth user, otherwise the delete fails or
  // leaves orphaned records.

  // 1) Owned workspaces and their child data.
  const { data: ownedWorkspaces } = await supabase
    .from('workspaces')
    .select('id')
    .eq('owner_id', userId)
    .is('deleted_at', null)
  const workspaceIds = ((ownedWorkspaces as { id: string }[]) || []).map((w) => w.id)

  const deleteIn = async (table: string, column: string, values: string[]) => {
    if (values.length === 0) return
    try {
      const { error } = await (supabase.from(table as never) as unknown as {
        delete: () => { in: (c: string, v: string[]) => Promise<{ error: unknown }> }
      }).delete().in(column, values)
      if (error) console.error(`[admin] delete ${table}.${column} failed:`, error)
    } catch (e) {
      console.error(`[admin] delete ${table}.${column} threw:`, e)
    }
  }

  const deleteBy = async (table: string, column: string, value: string) => {
    try {
      const { error } = await (supabase.from(table as never) as unknown as {
        delete: () => { eq: (c: string, v: string) => Promise<{ error: unknown }> }
      }).delete().eq(column, value)
      if (error) console.error(`[admin] delete ${table}.${column} failed:`, error)
    } catch (e) {
      console.error(`[admin] delete ${table}.${column} threw:`, e)
    }
  }

  if (workspaceIds.length > 0) {
    const workspaceChildTables = [
      'content',
      'content_shares',
      'planning_items',
      'planning_documents',
      'planning_shares',
      'strategy',
      'strategy_comments',
      'strategy_shares',
      'strategy_versions',
      'strategy_templates',
      'swot_cards',
      'calendar_events',
      'media',
      'shared_links',
      'publish_logs',
      'tasks',
      'campaigns',
      'leads',
      'referrals',
      'workspace_members',
    ]
    for (const table of workspaceChildTables) {
      await deleteIn(table, 'workspace_id', workspaceIds)
    }
  }

  // 2) Owned workspaces.
  await deleteBy('workspaces', 'owner_id', userId)

  // 3) Clear the user's references inside OTHER workspaces' content so the auth
  //    user delete (NO ACTION FK) does not fail.
  try {
    await (supabase.from('content' as never) as unknown as {
      update: (v: Record<string, unknown>) => {
        eq: (c: string, v: string) => Promise<{ error: unknown }>
      }
    })
      .update({ assigned_to: null, reviewer_id: null })
      .eq('assigned_to', userId)
  } catch (e) {
    console.error('[admin] clear content.assigned_to threw:', e)
  }

  // 4) User-scoped rows (auth.users FKs are NO ACTION).
  await deleteBy('workspace_members', 'user_id', userId)
  await deleteBy('subscriptions', 'user_id', userId)
  await deleteBy('payments', 'user_id', userId)
  await deleteBy('notifications', 'user_id', userId)
  await deleteBy('ai_usage_logs', 'user_id', userId)

  // 5) Finally remove the auth user (profiles cascades via on-delete cascade).
  const { error } = await supabase.auth.admin.deleteUser(userId)
  if (error) return { error: error.message }

  revalidatePath('/admin')
  return {}
}

export interface AnalyticsSeriesPoint {
  date: string
  count: number
}

export interface AnalyticsTopUser {
  user_id: string
  display_name: string | null
  email: string
  workspaces: number
  plan: string
}

export interface AdminAnalytics {
  total_users: number
  active_today: number
  active_week: number
  active_month: number
  new_users_series: AnalyticsSeriesPoint[]
  revenue_series: AnalyticsSeriesPoint[]
  plan_distribution: { plan: string; count: number }[]
  conversion_rate: number
  churn_rate: number
  total_revenue: number
  top_users: AnalyticsTopUser[]
}

const ANALYTICS_PAGE_CAP = 200

async function collectAll<T>(
  fetcher: (offset: number) => Promise<{ data: T[] | null; error: unknown }>,
): Promise<T[]> {
  const all: T[] = []
  for (let page = 0; page < ANALYTICS_PAGE_CAP; page++) {
    const offset = page * 1000
    const { data, error } = await fetcher(offset)
    if (error || !data) break
    all.push(...data)
    if (data.length < 1000) break
  }
  return all
}

export async function getAdminAnalytics(): Promise<AdminAnalytics> {
  const supabase = createAdminClient()
  const now = new Date()
  const dayBucket = (iso: string) => iso.slice(0, 10)

  const startOfDay = new Date(now)
  startOfDay.setHours(0, 0, 0, 0)
  const dayMs = 86_400_000
  const activeDayCutoff = startOfDay.getTime()
  const activeWeekCutoff = activeDayCutoff - 6 * dayMs
  const activeMonthCutoff = activeDayCutoff - 29 * dayMs
  const rangeStart = activeMonthCutoff

  // All auth users (capped) -> new-user + active-user metrics.
  const users = await collectAll<{ id: string; email: string | null; created_at: string; last_sign_in_at: string | null; user_metadata: { display_name?: string } | null }>(
    async (offset) => {
      const res = await supabase.auth.admin.listUsers({ page: offset / 1000 + 1, perPage: 1000 })
      return { data: (res.data?.users as never) || null, error: res.error }
    }
  )

  const newUsersMap = new Map<string, number>()
  let activeToday = 0
  let activeWeek = 0
  let activeMonth = 0

  for (const u of users) {
    const created = dayBucket(u.created_at)
    if (new Date(u.created_at).getTime() >= rangeStart) {
      newUsersMap.set(created, (newUsersMap.get(created) || 0) + 1)
    }
    const last = u.last_sign_in_at ? new Date(u.last_sign_in_at).getTime() : 0
    if (last >= activeDayCutoff) activeToday++
    if (last >= activeWeekCutoff) activeWeek++
    if (last >= activeMonthCutoff) activeMonth++
  }

  const newUsersSeries: AnalyticsSeriesPoint[] = []
  for (let i = 29; i >= 0; i--) {
    const d = new Date(rangeStart + i * dayMs)
    const key = d.toISOString().slice(0, 10)
    newUsersSeries.push({ date: key, count: newUsersMap.get(key) || 0 })
  }

  // Revenue: completed payments bucketed by day.
  const payments = await collectAll<{ amount_egp: number; created_at: string; status: string }>(
    async (offset) => {
      const { data, error } = await supabase
        .from('payments')
        .select('amount_egp, created_at, status')
        .order('created_at', { ascending: true })
        .range(offset, offset + 999)
      return { data: (data as never) || null, error }
    }
  )
  const revenueMap = new Map<string, number>()
  let totalRevenue = 0
  for (const p of payments) {
    if (p.status !== 'completed') continue
    totalRevenue += p.amount_egp || 0
    const key = dayBucket(p.created_at)
    if (new Date(p.created_at).getTime() >= rangeStart) {
      revenueMap.set(key, (revenueMap.get(key) || 0) + (p.amount_egp || 0))
    }
  }
  const revenueSeries: AnalyticsSeriesPoint[] = newUsersSeries.map((pt) => ({
    date: pt.date,
    count: revenueMap.get(pt.date) || 0,
  }))

  // Plan distribution + conversion + churn.
  const currentPlans = await getCurrentPlansByUser(supabase)
  const planDistribution = new Map<string, number>()
  let currentPaid = 0
  for (const plan of currentPlans.values()) {
    planDistribution.set(plan, (planDistribution.get(plan) || 0) + 1)
    if (plan !== 'free') currentPaid++
  }

  const subs = await collectAll<{ user_id: string; plans: { name: string } | null; status: string }>(
    async (offset) => {
      const { data, error } = await supabase
        .from('subscriptions')
        .select('user_id, status, plans(name)')
        .is('deleted_at', null)
        .range(offset, offset + 999)
      return { data: (data as never) || null, error }
    }
  )
  const everPaid = new Set<string>()
  for (const s of subs) {
    const name = s.plans?.name
    if (name && name !== 'free') everPaid.add(s.user_id)
  }
  const churnRate = everPaid.size === 0 ? 0 : ((everPaid.size - currentPaid) / everPaid.size) * 100
  const conversionRate = users.length === 0 ? 0 : (currentPaid / users.length) * 100

  // Top users by workspace count.
  const workspaceRows = await collectAll<{ owner_id: string }>(
    async (offset) => {
      const { data, error } = await supabase
        .from('workspaces')
        .select('owner_id')
        .is('deleted_at', null)
        .range(offset, offset + 999)
      return { data: (data as never) || null, error }
    }
  )
  const wsCount = new Map<string, number>()
  for (const w of workspaceRows) {
    if (!w.owner_id) continue
    wsCount.set(w.owner_id, (wsCount.get(w.owner_id) || 0) + 1)
  }
  const userMeta = new Map(users.map((u) => [u.id, u]))
  const topUsers: AnalyticsTopUser[] = [...wsCount.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([uid, count]) => {
      const u = userMeta.get(uid)
      return {
        user_id: uid,
        display_name: u?.user_metadata?.display_name || null,
        email: u?.email || '',
        workspaces: count,
        plan: currentPlans.get(uid) || 'free',
      }
    })

  return {
    total_users: users.length,
    active_today: activeToday,
    active_week: activeWeek,
    active_month: activeMonth,
    new_users_series: newUsersSeries,
    revenue_series: revenueSeries,
    plan_distribution: [...planDistribution.entries()].map(([plan, count]) => ({ plan, count })),
    conversion_rate: Math.round(conversionRate * 10) / 10,
    churn_rate: Math.round(churnRate * 10) / 10,
    total_revenue: totalRevenue,
    top_users: topUsers,
  }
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
