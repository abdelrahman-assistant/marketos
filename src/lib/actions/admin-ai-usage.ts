'use server'

import { revalidatePath } from 'next/cache'
import { cookies } from 'next/headers'
import { createClient, createAdminClient } from '@/lib/supabase/server'
import { requireUser } from './auth'
import { requirePlatformAdmin } from './admin-workspaces'
import { AuditService } from '@/lib/services/AuditService'
import type { AiUsageLog, AiUsageStats, AiUsageByDate, AiUsageListParams, TopConsumer } from '@/types/admin-ai-usage'

export async function logAiUsage(
  userId: string,
  workspaceId: string,
  generations: number,
  model: string,
) {
  try {
    const cookieStore = await cookies()
    const supabase = createClient(cookieStore)

    const { error } = await supabase.from('ai_usage_logs').insert({
      user_id: userId,
      workspace_id: workspaceId,
      generations,
      model,
    })

    if (error) console.error('logAiUsage error:', error)
  } catch (err) {
    console.error('logAiUsage exception:', err)
  }
}

export async function getAiUsageStats(params?: {
  workspaceId?: string
}): Promise<AiUsageStats> {
  const { supabase } = await requirePlatformAdmin()

  const { data, error } = await supabase.rpc('admin_get_ai_stats', {
    p_workspace_id: params?.workspaceId || null,
  })

  if (error) throw new Error(error.message)

  const row = (data as Record<string, unknown> | null) || {}

  const totalGenerations = Number(row.total_generations) || 0
  const todayGenerations = Number(row.today_generations) || 0
  const monthGenerations = Number(row.month_generations) || 0
  const activeUsers = Number(row.active_ai_users) || 0
  const activeWorkspaces = Number(row.active_ai_workspaces) || 0
  const totalWorkspaces = Number(row.total_workspaces) || 0
  const mostUsedModel = (row.most_used_model as string) || null
  const mostUsedModelCount = Number(row.most_used_model_count) || 0

  const compliancePercentage = totalWorkspaces > 0
    ? Math.round(((totalWorkspaces - activeWorkspaces) / totalWorkspaces) * 100)
    : 100

  return {
    total_generations: totalGenerations,
    today_generations: todayGenerations,
    month_generations: monthGenerations,
    active_ai_users: activeUsers,
    avg_per_user: activeUsers > 0 ? Math.round(totalGenerations / activeUsers) : 0,
    avg_per_workspace: activeWorkspaces > 0 ? Math.round(totalGenerations / activeWorkspaces) : 0,
    most_used_model: mostUsedModel,
    most_used_model_count: mostUsedModelCount,
    compliance_percentage: compliancePercentage,
  }
}

export async function getAiUsageByDate(params: {
  dateRange: 'daily' | 'weekly' | 'monthly'
  workspaceId?: string
}): Promise<AiUsageByDate[]> {
  const { supabase } = await requirePlatformAdmin()

  let query = supabase
    .from('ai_usage_logs')
    .select('generations, created_at')

  if (params.workspaceId) {
    query = query.eq('workspace_id', params.workspaceId)
  }

  const now = new Date()
  let startDate: Date
  let format: Intl.DateTimeFormatOptions

  switch (params.dateRange) {
    case 'daily':
      startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
      format = { month: 'short', day: 'numeric' }
      break
    case 'weekly':
      startDate = new Date(now.getTime() - 84 * 24 * 60 * 60 * 1000)
      format = { month: 'short', day: 'numeric' }
      break
    case 'monthly':
      startDate = new Date(now.getFullYear() - 1, now.getMonth(), 1)
      format = { month: 'short', year: '2-digit' }
      break
  }

  query = query.gte('created_at', startDate.toISOString()).order('created_at', { ascending: true })

  const { data } = await query
  if (!data || data.length === 0) return []

  const grouped = new Map<string, number>()
  for (const row of data) {
    const d = new Date(row.created_at)
    let key: string
    if (params.dateRange === 'monthly') {
      key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    } else if (params.dateRange === 'weekly') {
      const weekStart = new Date(d)
      weekStart.setDate(d.getDate() - d.getDay())
      key = weekStart.toISOString().slice(0, 10)
    } else {
      key = d.toISOString().slice(0, 10)
    }
    grouped.set(key, (grouped.get(key) || 0) + (row.generations || 0))
  }

  return Array.from(grouped.entries())
    .map(([date, count]) => ({ date, count }))
    .sort((a, b) => a.date.localeCompare(b.date))
}

async function resolveUserEmails(userIds: string[]): Promise<Map<string, string>> {
  const uniqueIds = [...new Set(userIds.filter(Boolean))]
  if (uniqueIds.length === 0) return new Map()

  const adminClient = createAdminClient()
  const result = new Map<string, string>()

  const { data: profiles } = await adminClient
    .from('user_profiles')
    .select('user_id, email')
    .in('user_id', uniqueIds)

  for (const p of profiles || []) {
    if (p.email) result.set(p.user_id, p.email)
  }

  const missing = uniqueIds.filter((id) => !result.has(id))
  for (const id of missing) {
    try {
      const { data } = await adminClient.auth.admin.getUserById(id)
      if (data?.user?.email) result.set(id, data.user.email)
    } catch (e) {
      console.error('[admin-ai-usage] getUserById fallback:', e)
    }
  }

  return result
}

export async function getTopAiUsers(params?: {
  limit?: number
  dateRange?: string
}): Promise<TopConsumer[]> {
  const { supabase } = await requirePlatformAdmin()
  const limit = params?.limit || 10

  let days: number | null = null
  if (params?.dateRange === '7d') days = 7
  else if (params?.dateRange === '30d') days = 30
  else if (params?.dateRange === '90d') days = 90

  const { data, error } = await supabase.rpc('admin_get_ai_top_users', {
    p_limit: limit,
    p_days: days,
  })

  if (error) throw new Error(error.message)

  const rows = (data || []) as { user_id: string; total_generations: number }[]
  if (rows.length === 0) return []

  const emailMap = await resolveUserEmails(rows.map((r) => r.user_id))

  const total = rows.reduce((sum, r) => sum + Number(r.total_generations || 0), 0)

  return rows.map((r) => ({
    id: r.user_id,
    label: emailMap.get(r.user_id) || 'Unknown',
    generations: Number(r.total_generations) || 0,
    percentage: total > 0 ? Math.round((Number(r.total_generations || 0) / total) * 100) : 0,
  }))
}

export async function getTopAiWorkspaces(params?: {
  limit?: number
  dateRange?: string
}): Promise<TopConsumer[]> {
  const { supabase } = await requirePlatformAdmin()
  const limit = params?.limit || 10

  let days: number | null = null
  if (params?.dateRange === '7d') days = 7
  else if (params?.dateRange === '30d') days = 30
  else if (params?.dateRange === '90d') days = 90

  const { data, error } = await supabase.rpc('admin_get_ai_top_workspaces', {
    p_limit: limit,
    p_days: days,
  })

  if (error) throw new Error(error.message)

  const rows = (data || []) as { workspace_id: string; workspace_name: string; total_generations: number }[]
  if (rows.length === 0) return []

  const total = rows.reduce((sum, r) => sum + Number(r.total_generations || 0), 0)

  return rows.map((r) => ({
    id: r.workspace_id,
    label: r.workspace_name || 'Unknown',
    generations: Number(r.total_generations) || 0,
    percentage: total > 0 ? Math.round((Number(r.total_generations || 0) / total) * 100) : 0,
  }))
}

export async function getAiUsageList(
  params: AiUsageListParams = {},
): Promise<{ data: AiUsageLog[]; total: number }> {
  const { supabase } = await requirePlatformAdmin()

  const page = params.page || 1
  const pageSize = params.pageSize || 20
  const offset = (page - 1) * pageSize

  let query = supabase
    .from('ai_usage_logs')
    .select(`
      id, user_id, workspace_id, generations, model, created_at,
      workspaces!inner ( name )
    `, { count: 'exact' })

  if (params.search) {
    query = query.or(
      `workspaces.name.ilike.%${params.search}%`,
    )
  }

  if (params.workspace_id) {
    query = query.eq('workspace_id', params.workspace_id)
  }

  if (params.model) {
    query = query.eq('model', params.model)
  }

  if (params.date_from) {
    query = query.gte('created_at', params.date_from)
  }

  if (params.date_to) {
    query = query.lte('created_at', params.date_to)
  }

  const sort = params.sort || 'created_at'
  const order = params.order || 'desc'
  query = query.order(sort, { ascending: order === 'asc' })
  query = query.range(offset, offset + pageSize - 1)

  const { data, error, count } = await query

  if (error) throw new Error(error.message)

  const rows = (data || []) as any[]
  const userIds = [...new Set(rows.map((r) => r.user_id).filter(Boolean))]
  const emailMap = await resolveUserEmails(userIds)

  const mapped = rows.map((r) => ({
    id: r.id,
    user_id: r.user_id,
    workspace_id: r.workspace_id,
    generations: r.generations,
    model: r.model,
    created_at: r.created_at,
    user_email: emailMap.get(r.user_id) || 'Unknown',
    workspace_name: r.workspaces?.name || 'Unknown',
  }))

  return { data: mapped, total: count || 0 }
}

export async function getDistinctAiModels(): Promise<string[]> {
  const { supabase } = await requirePlatformAdmin()

  const { data } = await supabase
    .from('ai_usage_logs')
    .select('model')
    .not('model', 'is', null)
    .order('model')

  const models = new Set<string>()
  for (const row of data || []) {
    if (row.model) models.add(row.model)
  }

  return Array.from(models).sort()
}
