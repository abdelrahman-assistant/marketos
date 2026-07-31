import { createClient, createAdminClient } from '@/lib/supabase/server'
import { cookies } from 'next/headers'
import { requirePlatformAdmin } from './admin-workspaces'

async function getRpcClient() {
  const cookieStore = await cookies()
  return createClient(cookieStore)
}

export interface AdminOverview {
  totalUsers: number
  activeWorkspaces: number
  activeSubscriptions: number
  monthlyRevenue: number
  totalContentPublished: number
}

export async function getAdminOverview(): Promise<AdminOverview> {
  try {
    await requirePlatformAdmin()
    const supabase = await getRpcClient()
    const { data, error } = await supabase.rpc('admin_get_overview')
    if (error || !data || !Array.isArray(data) || data.length === 0) {
      return { totalUsers: 0, activeWorkspaces: 0, activeSubscriptions: 0, monthlyRevenue: 0, totalContentPublished: 0 }
    }
    const row = data[0] as Record<string, unknown>
    return {
      totalUsers: Number(row.total_users) || 0,
      activeWorkspaces: Number(row.active_workspaces) || 0,
      activeSubscriptions: Number(row.active_subscriptions) || 0,
      monthlyRevenue: Number(row.monthly_revenue) || 0,
      totalContentPublished: Number(row.total_content_published) || 0,
    }
  } catch (e) {
    console.error('[admin] getAdminOverview:', e)
    return { totalUsers: 0, activeWorkspaces: 0, activeSubscriptions: 0, monthlyRevenue: 0, totalContentPublished: 0 }
  }
}

export interface AdminPlatformAnalytics {
  totalPublished: number
  totalFailed: number
  activePlatforms: string[]
}

export async function getAdminAnalytics(): Promise<AdminPlatformAnalytics> {
  try {
    await requirePlatformAdmin()
    const supabase = await getRpcClient()
    const { data, error } = await supabase.rpc('admin_get_analytics')
    if (error || !data || !Array.isArray(data) || data.length === 0) {
      return { totalPublished: 0, totalFailed: 0, activePlatforms: [] }
    }
    const row = data[0] as Record<string, unknown>
    return {
      totalPublished: Number(row.total_published) || 0,
      totalFailed: Number(row.total_failed) || 0,
      activePlatforms: (row.active_platforms as string[]) || [],
    }
  } catch (e) {
    console.error('[admin] getAdminAnalytics:', e)
    return { totalPublished: 0, totalFailed: 0, activePlatforms: [] }
  }
}

export interface AdminUser {
  email: string | null
  displayName: string | null
  workspaceCount: number
  plan: string
  createdAt: string
}

export async function getAdminUsers(): Promise<AdminUser[]> {
  try {
    await requirePlatformAdmin()
    const supabase = await getRpcClient()
    const { data, error } = await supabase.rpc('admin_get_users')
    if (error || !data || !Array.isArray(data)) return []
    return data.map((u: Record<string, unknown>) => ({
      email: (u.email as string) || null,
      displayName: (u.display_name as string) || null,
      workspaceCount: Number(u.workspace_count) || 0,
      plan: (u.plan as string) || 'Free',
      createdAt: (u.created_at as string) || '',
    }))
  } catch (e) {
    console.error('[admin] getAdminUsers:', e)
    return []
  }
}

export interface AdminWorkspace {
  id: string
  name: string
  ownerEmail: string | null
  memberCount: number
  plan: string
  status: string
  createdAt: string
}

export async function getAdminWorkspaces(): Promise<AdminWorkspace[]> {
  try {
    await requirePlatformAdmin()
    const supabase = await getRpcClient()
    const { data, error } = await supabase.rpc('admin_get_workspaces')
    if (error || !data || !Array.isArray(data)) return []
    return data.map((w: Record<string, unknown>) => ({
      id: (w.id as string) || '',
      name: (w.name as string) || '',
      ownerEmail: (w.owner_email as string) || null,
      memberCount: Number(w.member_count) || 1,
      plan: (w.plan as string) || 'Free',
      status: (w.status as string) || 'Active',
      createdAt: (w.created_at as string) || '',
    }))
  } catch (e) {
    console.error('[admin] getAdminWorkspaces:', e)
    return []
  }
}

export interface AdminSubscription {
  userId: string
  userEmail: string | null
  plan: string
  status: string
  amount: number
  startedAt: string
  expiresAt: string | null
}

export async function getAdminSubscriptions(): Promise<AdminSubscription[]> {
  try {
    await requirePlatformAdmin()
    const supabase = await getRpcClient()
    const { data, error } = await supabase.rpc('admin_get_subscriptions')
    if (error || !data || !Array.isArray(data)) return []
    return data.map((s: Record<string, unknown>) => ({
      userId: (s.user_id as string) || '',
      userEmail: (s.user_email as string) || null,
      plan: (s.plan as string) || '',
      status: (s.status as string) || '',
      amount: Number(s.amount_egp) || 0,
      startedAt: (s.started_at as string) || '',
      expiresAt: (s.expires_at as string) || null,
    }))
  } catch (e) {
    console.error('[admin] getAdminSubscriptions:', e)
    return []
  }
}

export interface AdminPayment {
  id: string
  userEmail: string | null
  amount: number
  plan: string
  status: string
  date: string
}

export async function getAdminPayments(): Promise<AdminPayment[]> {
  try {
    await requirePlatformAdmin()
    const supabase = createAdminClient()

    const { data: payments } = await supabase
      .from('payments')
      .select('id, subscription_id, amount_egp, status, created_at, completed_at')
      .order('created_at', { ascending: false })
      .limit(100)

    if (!payments || payments.length === 0) return []

    const subIds = payments.map((p) => p.subscription_id).filter(Boolean) as string[]
    const { data: subs } = await supabase
      .from('subscriptions')
      .select('id, plan_id, user_id, workspace_id')
      .in('id', subIds)

    const planIds = [...new Set((subs || []).map((s) => s.plan_id).filter(Boolean))] as string[]
    const { data: plans } = await supabase
      .from('plans')
      .select('id, name')
      .in('id', planIds)

    const planMap = new Map((plans || []).map((p) => [p.id, p.name]))
    const subPlanMap = new Map((subs || []).map((s) => [s.id, planMap.get(s.plan_id) || '']))
    const subUserMap = new Map((subs || []).map((s) => [s.id, s.user_id]))

    const userIds = [...new Set((subs || []).map((s) => s.user_id).filter(Boolean))] as string[]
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

    return payments.map((p) => {
      const userId = subUserMap.get(p.subscription_id as string)
      return {
        id: p.id as string,
        userEmail: userId ? (emailMap.get(userId) || null) : null,
        amount: (p.amount_egp as number) || 0,
        plan: subPlanMap.get(p.subscription_id as string) || '',
        status: (p.status as string) || '',
        date: (p.completed_at as string) || (p.created_at as string) || '',
      }
    })
  } catch (e) {
    console.error('[admin] getAdminPayments:', e)
    return []
  }
}

export async function getAdminAiUsage() {
  try {
    await requirePlatformAdmin()
    const supabase = await getRpcClient()
    const { count } = await supabase
      .from('workspaces')
      .select('*', { count: 'exact', head: true })
      .is('deleted_at', null)
    return { total: count || 0, withUsage: 0, dailyAvg: 0 }
  } catch (e) {
    console.error('[admin] getAdminAiUsage:', e)
    return { total: 0, withUsage: 0, dailyAvg: 0 }
  }
}
