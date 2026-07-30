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

  const { data: profileRaw, error: profileError } = await supabase.rpc('is_platform_admin')
  if (!profileRaw) throw new Error('Forbidden')

  let baseQuery = supabase.from('ai_usage_logs').select('generations, model, user_id, workspace_id, created_at')

  if (params?.workspaceId) {
    baseQuery = baseQuery.eq('workspace_id', params.workspaceId)
  }

  const { data: allLogs } = await baseQuery

  if (!allLogs) {
    return {
      total_generations: 0,
      today_generations: 0,
      month_generations: 0,
      active_ai_users: 0,
      avg_per_user: 0,
      avg_per_workspace: 0,
      most_used_model: null,
      most_used_model_count: 0,
      compliance_percentage: 100,
    }
  }

  const now = new Date()
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)

  const totalGenerations = allLogs.reduce((sum, l) => sum + (l.generations || 0), 0)
  const todayGenerations = allLogs
    .filter((l) => new Date(l.created_at) >= todayStart)
    .reduce((sum, l) => sum + (l.generations || 0), 0)
  const monthGenerations = allLogs
    .filter((l) => new Date(l.created_at) >= monthStart)
    .reduce((sum, l) => sum + (l.generations || 0), 0)

  const activeUsers = new Set(allLogs.map((l) => l.user_id)).size
  const activeWorkspaces = new Set(allLogs.map((l) => l.workspace_id)).size

  const modelCounts = new Map<string, number>()
  for (const l of allLogs) {
    if (l.model) {
      modelCounts.set(l.model, (modelCounts.get(l.model) || 0) + 1)
    }
  }
  let mostUsedModel: string | null = null
  let mostUsedModelCount = 0
  for (const [model, count] of modelCounts) {
    if (count > mostUsedModelCount) {
      mostUsedModel = model
      mostUsedModelCount = count
    }
  }

  const { count: workspaceCount } = await supabase
    .from('workspaces')
    .select('*', { count: 'exact', head: true })

  const totalWorkspaces = workspaceCount || 0
  const compliancePercentage = totalWorkspaces > 0
    ? Math.round(((totalWorkspaces - (activeWorkspaces || 0)) / totalWorkspaces) * 100)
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
  if (userIds.length === 0) return new Map()
  const adminClient = createAdminClient()
  const result = new Map<string, string>()
  for (const id of userIds) {
    try {
      const { data } = await adminClient.auth.admin.getUserById(id)
      if (data?.user?.email) result.set(id, data.user.email)
    } catch {}
  }
  return result
}

export async function getTopAiUsers(params?: {
  limit?: number
  dateRange?: string
}): Promise<TopConsumer[]> {
  const { supabase } = await requirePlatformAdmin()
  const limit = params?.limit || 10

  let query = supabase
    .from('ai_usage_logs')
    .select('user_id, generations')

  if (params?.dateRange) {
    const now = new Date()
    let startDate: Date
    if (params.dateRange === '30d') startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
    else if (params.dateRange === '7d') startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
    else if (params.dateRange === '90d') startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000)
    else startDate = new Date(0)
    query = query.gte('created_at', startDate.toISOString())
  }

  const { data } = await query
  if (!data || data.length === 0) return []

  const genMap = new Map<string, number>()
  for (const row of data) {
    genMap.set(row.user_id, (genMap.get(row.user_id) || 0) + (row.generations || 0))
  }

  const userIds = Array.from(genMap.keys())
  const emailMap = await resolveUserEmails(userIds)

  const total = Array.from(genMap.values()).reduce((sum, g) => sum + g, 0)
  const sorted = Array.from(genMap.entries())
    .map(([id, gens]) => ({ id, label: emailMap.get(id) || 'Unknown', generations: gens, percentage: total > 0 ? Math.round((gens / total) * 100) : 0 }))
    .sort((a, b) => b.generations - a.generations)
    .slice(0, limit)

  return sorted
}

export async function getTopAiWorkspaces(params?: {
  limit?: number
  dateRange?: string
}): Promise<TopConsumer[]> {
  const { supabase } = await requirePlatformAdmin()
  const limit = params?.limit || 10

  let query = supabase
    .from('ai_usage_logs')
    .select('workspace_id, generations, workspaces!inner(name)')

  if (params?.dateRange) {
    const now = new Date()
    let startDate: Date
    if (params.dateRange === '30d') startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
    else if (params.dateRange === '7d') startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
    else if (params.dateRange === '90d') startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000)
    else startDate = new Date(0)
    query = query.gte('created_at', startDate.toISOString())
  }

  const { data } = await query
  if (!data || data.length === 0) return []

  const wsMap = new Map<string, { name: string; generations: number }>()
  for (const row of data) {
    const existing = wsMap.get(row.workspace_id)
    const name = (row as any).workspaces?.name || 'Unknown'
    if (existing) {
      existing.generations += row.generations || 0
    } else {
      wsMap.set(row.workspace_id, { name, generations: row.generations || 0 })
    }
  }

  const total = Array.from(wsMap.values()).reduce((sum, w) => sum + w.generations, 0)
  const sorted = Array.from(wsMap.entries())
    .map(([id, w]) => ({ id, label: w.name, generations: w.generations, percentage: total > 0 ? Math.round((w.generations / total) * 100) : 0 }))
    .sort((a, b) => b.generations - a.generations)
    .slice(0, limit)

  return sorted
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
