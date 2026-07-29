import { createClient, createAdminClient } from '@/lib/supabase/server'
import { cookies } from 'next/headers'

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
  } catch {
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
  } catch {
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
  } catch {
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
  } catch {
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
  } catch {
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
    const supabase = createAdminClient()
    const { data } = await supabase
      .from('payments')
      .select(`
        id, amount_egp, status, created_at, completed_at,
        subscriptions!inner(plan_id, plans!inner(name), users!inner(email))
      `)
      .order('created_at', { ascending: false })
      .limit(100)

    if (!data) return []

    return data.map((p: Record<string, unknown>) => {
      const sub = p.subscriptions as Record<string, unknown> || {}
      const plan = sub.plans as Record<string, unknown> || {}
      const user = sub.users as Record<string, unknown> || {}
      return {
        id: p.id as string,
        userEmail: (user.email as string) || null,
        amount: (p.amount_egp as number) || 0,
        plan: (plan.name as string) || '',
        status: (p.status as string) || '',
        date: (p.completed_at as string) || (p.created_at as string) || '',
      }
    })
  } catch {
    return []
  }
}

export async function getAdminAiUsage() {
  try {
    const supabase = await getRpcClient()
    const { count } = await supabase
      .from('workspaces')
      .select('*', { count: 'exact', head: true })
      .is('deleted_at', null)
    return { total: count || 0, withUsage: 0, dailyAvg: 0 }
  } catch {
    return { total: 0, withUsage: 0, dailyAvg: 0 }
  }
}
