'use server'

import { revalidatePath } from 'next/cache'
import { createAdminClient } from '@/lib/supabase/server'
import { requirePlatformAdmin } from './admin-workspaces'
import { AuditService } from '@/lib/services/AuditService'
import type { PublishingQueueItem, PublishingQueueListParams, PublishingHistoryItem, PublishingHistoryListParams } from '@/types/admin-publishing'

export async function getPublishingQueue(
  params: PublishingQueueListParams = {},
): Promise<{ data: PublishingQueueItem[]; total: number }> {
  const { supabase } = await requirePlatformAdmin()

  const page = params.page || 1
  const pageSize = params.pageSize || 20
  const offset = (page - 1) * pageSize

  const statusFilter = params.status || 'queued,publishing,failed'

  let query = supabase
    .from('publish_logs')
    .select(`
      id, content_id, status, error_message, attempted_at, published_at,
      content!inner ( id, title, caption, platform, workspace_id, scheduled_at, workspaces!inner ( name, owner_id ) ),
      connected_accounts ( account_name )
    `, { count: 'exact' })

  const statuses = statusFilter.split(',').map((s) => s.trim()).filter(Boolean)
  if (statuses.length > 0) {
    query = query.in('status', statuses)
  }

  if (params.search) {
    query = query.or(
      `content.title.ilike.%${params.search}%,content.caption.ilike.%${params.search}%`,
    )
  }

  if (params.platform) {
    query = query.eq('content.platform', params.platform)
  }

  if (params.workspace_id) {
    query = query.eq('content.workspace_id', params.workspace_id)
  }

  if (params.date_from) {
    query = query.gte('attempted_at', params.date_from)
  }

  if (params.date_to) {
    query = query.lte('attempted_at', params.date_to)
  }

  const sort = params.sort || 'attempted_at'
  const order = params.order || 'desc'
  query = query.order(sort, { ascending: order === 'asc' })
  query = query.range(offset, offset + pageSize - 1)

  const { data, error, count } = await query

  if (error) throw new Error(error.message)

  const rows = (data || []) as any[]

  const ownerIds = rows.map((r: any) => r.content?.workspaces?.owner_id).filter(Boolean) as string[]
  const emailMap = await resolveUserEmails(ownerIds)

  const mapped: PublishingQueueItem[] = rows.map((r) => {
    const content = r.content || {}
    const workspace = content.workspaces || {}
    const userEmail = emailMap.get(workspace.owner_id) || null

    return {
      id: r.id,
      content_id: content.id,
      content_title: content.title || 'Untitled',
      content_caption: content.caption || null,
      workspace_id: content.workspace_id,
      workspace_name: workspace.name || 'Unknown',
      user_email: userEmail,
      platform: content.platform || 'unknown',
      status: r.status,
      connected_account_name: r.connected_accounts?.account_name || null,
      scheduled_at: content.scheduled_at || null,
      attempts: 0,
      error_message: r.error_message || null,
      created_at: r.attempted_at,
    }
  })

  return { data: mapped, total: count || 0 }
}

export async function retryPublishing(itemId: string) {
  const { supabase, user } = await requirePlatformAdmin()
  try {
    const { data: log } = await supabase
      .from('publish_logs')
      .select('id, status')
      .eq('id', itemId)
      .single()

    if (!log) throw new Error('Publishing log not found')
    if (!['queued', 'failed'].includes(log.status)) {
      throw new Error('Only queued or failed items can be retried')
    }

    const { error } = await supabase
      .from('publish_logs')
      .update({ status: 'queued', error_message: null })
      .eq('id', itemId)

    if (error) throw new Error(error.message)

    await AuditService.log(supabase, 'publishing.retry', 'publish_log', itemId, { itemId }, user.id)
    revalidatePath('/owner/publishing/queue')
  } catch (e) {
    await AuditService.logError(supabase, 'publishing.retry', 'publish_log', itemId, e, { itemId }, user.id)
    throw e
  }
}

export async function retryBulkPublishing(itemIds: string[]) {
  const { supabase, user } = await requirePlatformAdmin()
  try {
    const { data: logs } = await supabase
      .from('publish_logs')
      .select('id, status')
      .in('id', itemIds)

    if (!logs || logs.length === 0) throw new Error('No valid items found')

    const retryable = logs.filter((l) => ['queued', 'failed'].includes(l.status))
    if (retryable.length === 0) throw new Error('No retryable items found')

    const ids = retryable.map((l) => l.id)

    const { error } = await supabase
      .from('publish_logs')
      .update({ status: 'queued', error_message: null })
      .in('id', ids)

    if (error) throw new Error(error.message)

    await AuditService.log(supabase, 'publishing.retry_bulk', 'publish_log', null, { itemIds: ids, count: ids.length }, user.id)
    revalidatePath('/owner/publishing/queue')
  } catch (e) {
    await AuditService.logError(supabase, 'publishing.retry_bulk', 'publish_log', null, e, { itemIds }, user.id)
    throw e
  }
}

export async function cancelPublishing(itemId: string) {
  const { supabase, user } = await requirePlatformAdmin()
  try {
    const { data: log } = await supabase
      .from('publish_logs')
      .select('id, status')
      .eq('id', itemId)
      .single()

    if (!log) throw new Error('Publishing log not found')
    if (!['queued', 'publishing'].includes(log.status)) {
      throw new Error('Only queued or publishing items can be canceled')
    }

    const { error } = await supabase
      .from('publish_logs')
      .update({ status: 'canceled' })
      .eq('id', itemId)

    if (error) throw new Error(error.message)

    await AuditService.log(supabase, 'publishing.cancel', 'publish_log', itemId, { itemId }, user.id)
    revalidatePath('/owner/publishing/queue')
  } catch (e) {
    await AuditService.logError(supabase, 'publishing.cancel', 'publish_log', itemId, e, { itemId }, user.id)
    throw e
  }
}

export async function cancelBulkPublishing(itemIds: string[]) {
  const { supabase, user } = await requirePlatformAdmin()
  try {
    const { data: logs } = await supabase
      .from('publish_logs')
      .select('id, status')
      .in('id', itemIds)

    if (!logs || logs.length === 0) throw new Error('No valid items found')

    const cancelable = logs.filter((l) => ['queued', 'publishing'].includes(l.status))
    if (cancelable.length === 0) throw new Error('No cancelable items found')

    const ids = cancelable.map((l) => l.id)

    const { error } = await supabase
      .from('publish_logs')
      .update({ status: 'canceled' })
      .in('id', ids)

    if (error) throw new Error(error.message)

    await AuditService.log(supabase, 'publishing.cancel_bulk', 'publish_log', null, { itemIds: ids, count: ids.length }, user.id)
    revalidatePath('/owner/publishing/queue')
  } catch (e) {
    await AuditService.logError(supabase, 'publishing.cancel_bulk', 'publish_log', null, e, { itemIds }, user.id)
    throw e
  }
}

export async function getPublishingHistory(
  params: PublishingHistoryListParams = {},
): Promise<{ data: PublishingHistoryItem[]; total: number; totalPublished: number; totalFailed: number }> {
  const { supabase } = await requirePlatformAdmin()

  const page = params.page || 1
  const pageSize = params.pageSize || 20
  const offset = (page - 1) * pageSize

  let countQuery = supabase
    .from('publish_logs')
    .select(`
      status,
      content!inner ( id, title, caption, platform )
    `, { count: 'exact', head: false })
    .in('status', ['published', 'failed', 'canceled'])

  if (params.search) {
    countQuery = countQuery.or(
      `content.title.ilike.%${params.search}%,content.caption.ilike.%${params.search}%`,
    )
  }

  if (params.status && params.status !== 'all') {
    countQuery = countQuery.eq('status', params.status)
  }

  if (params.platform) {
    countQuery = countQuery.eq('content.platform', params.platform)
  }

  const countPromise = countQuery

  let query = supabase
    .from('publish_logs')
    .select(`
      id, content_id, status, error_message, attempted_at, published_at,
      platform_post_id, platform_post_url,
      content!inner ( id, title, caption, platform, workspace_id, scheduled_at, workspaces!inner ( name, owner_id ) ),
      connected_accounts ( account_name )
    `, { count: 'exact' })
    .in('status', ['published', 'failed', 'canceled'])

  if (params.search) {
    query = query.or(
      `content.title.ilike.%${params.search}%,content.caption.ilike.%${params.search}%`,
    )
  }

  if (params.status && params.status !== 'all') {
    query = query.eq('status', params.status)
  }

  if (params.platform) {
    query = query.eq('content.platform', params.platform)
  }

  if (params.workspace_id) {
    query = query.eq('content.workspace_id', params.workspace_id)
  }

  if (params.date_from) {
    query = query.gte('attempted_at', params.date_from)
  }

  if (params.date_to) {
    query = query.lte('attempted_at', params.date_to)
  }

  const sort = params.sort || 'attempted_at'
  const order = params.order || 'desc'
  query = query.order(sort, { ascending: order === 'asc' })
  query = query.range(offset, offset + pageSize - 1)

  const [countResult, { data, error, count }] = await Promise.all([
    countPromise,
    query,
  ])

  if (error) throw new Error(error.message)

  const allStatuses = (countResult.data || []) as { status: string }[]
  const totalPublished = allStatuses.filter((s) => s.status === 'published').length
  const totalFailed = allStatuses.filter((s) => s.status === 'failed').length

  const rows = (data || []) as any[]

  const ownerIds = rows.map((r: any) => r.content?.workspaces?.owner_id).filter(Boolean) as string[]
  const emailMap = await resolveUserEmails(ownerIds)

  const mapped: PublishingHistoryItem[] = rows.map((r) => {
    const content = r.content || {}
    const workspace = content.workspaces || {}
    const userEmail = emailMap.get(workspace.owner_id) || null

    let timeTaken: number | null = null
    if (r.published_at && content.scheduled_at) {
      const pub = new Date(r.published_at).getTime()
      const sched = new Date(content.scheduled_at).getTime()
      timeTaken = Math.round((pub - sched) / 1000)
    }

    return {
      id: r.id,
      content_id: content.id,
      content_title: content.title || 'Untitled',
      workspace_id: content.workspace_id,
      workspace_name: workspace.name || 'Unknown',
      user_email: userEmail,
      platform: content.platform || 'unknown',
      status: r.status,
      connected_account_name: r.connected_accounts?.account_name || null,
      platform_post_url: r.platform_post_url || null,
      platform_post_id: r.platform_post_id || null,
      error_message: r.error_message || null,
      attempted_at: r.attempted_at,
      published_at: r.published_at || null,
      time_taken_seconds: timeTaken,
    }
  })

  return { data: mapped, total: count || 0, totalPublished, totalFailed }
}

export async function exportPublishingHistory(params: PublishingHistoryListParams = {}): Promise<string> {
  const { data } = await getPublishingHistory({
    ...params,
    pageSize: 10000,
  })

  const headers = ['Content Title', 'Workspace', 'User', 'Platform', 'Status', 'Attempted At', 'Published At', 'Post URL', 'Error']
  const rows = data.map((item) => [
    item.content_title,
    item.workspace_name || '',
    item.user_email || '',
    item.platform,
    item.status,
    item.attempted_at,
    item.published_at || '',
    item.platform_post_url || '',
    item.error_message || '',
  ].map((v) => `"${v.replace(/"/g, '""')}"`).join(','))

  return [headers.join(','), ...rows].join('\n')
}

async function resolveUserEmails(userIds: string[]): Promise<Map<string, string | null>> {
  const uniqueIds = [...new Set(userIds.filter(Boolean))]
  const emailMap = new Map<string, string | null>()

  if (uniqueIds.length === 0) return emailMap

  const adminClient = createAdminClient()

  const { data: profiles } = await adminClient
    .from('user_profiles')
    .select('user_id, email')
    .in('user_id', uniqueIds)

  for (const p of profiles || []) {
    if (p.email) emailMap.set(p.user_id, p.email)
  }

  const missing = uniqueIds.filter((id) => !emailMap.has(id))
  for (const id of missing) {
    try {
      const { data: user } = await adminClient.auth.admin.getUserById(id)
      emailMap.set(id, user?.user?.email || null)
    } catch {
      emailMap.set(id, null)
    }
  }

  return emailMap
}

async function getUserEmail(userId: string | null): Promise<string | null> {
  if (!userId) return null
  const map = await resolveUserEmails([userId])
  return map.get(userId) || null
}

export interface PublishingDashboardData {
  queueOverview: {
    queued: number
    publishing: number
    publishedToday: number
    failedToday: number
    successRate: number
  }
  platformHealth: {
    platform: string
    status: string
    accountName: string | null
    lastSuccess: string | null
    lastError: string | null
  }[]
  deadJobs: {
    id: string
    contentTitle: string
    platform: string
    error: string | null
    retryCount: number
    lastAttempt: string
  }[]
  recentWebhooks: {
    id: string
    eventType: string
    direction: string
    status: string | null
    createdAt: string
  }[]
}

export async function getPublishingDashboardData(): Promise<PublishingDashboardData> {
  const { supabase } = await requirePlatformAdmin()

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const todayISO = today.toISOString()

  const [queuedCount, publishingCount, publishedTodayCount, failedTodayCount, connectedAccounts, deadJobs, recentWebhooks] = await Promise.all([
    supabase.from('publish_logs').select('id', { count: 'exact', head: true }).eq('status', 'queued'),
    supabase.from('publish_logs').select('id', { count: 'exact', head: true }).eq('status', 'publishing'),
    supabase.from('publish_logs').select('id', { count: 'exact', head: true }).eq('status', 'published').gte('attempted_at', todayISO),
    supabase.from('publish_logs').select('id', { count: 'exact', head: true }).eq('status', 'failed').gte('attempted_at', todayISO),
    supabase.from('connected_accounts').select('platform, status, account_name, created_at'),
    supabase
      .from('publish_logs')
      .select(`
        id, status, error_message, attempted_at,
        content!inner ( title, platform )
      `)
      .eq('status', 'failed')
      .order('attempted_at', { ascending: false })
      .limit(20),
    supabase
      .from('webhook_logs')
      .select('id, event_type, direction, status, created_at')
      .order('created_at', { ascending: false })
      .limit(10),
  ])

  const queued = queuedCount.count || 0
  const publishing = publishingCount.count || 0
  const publishedToday = publishedTodayCount.count || 0
  const failedToday = failedTodayCount.count || 0
  const totalToday = publishedToday + failedToday
  const successRate = totalToday > 0 ? Math.round((publishedToday / totalToday) * 100) : 100

  const connectedRows = (connectedAccounts.data || []) as any[]
  const platformMap = new Map<string, any>()

  for (const account of connectedRows) {
    const existing = platformMap.get(account.platform)
    if (!existing || new Date(account.created_at) > new Date(existing.created_at)) {
      platformMap.set(account.platform, {
        platform: account.platform,
        status: account.status,
        accountName: account.account_name,
        lastSuccess: null,
        lastError: null,
      })
    }
  }

  await Promise.all(Array.from(platformMap.keys()).map(async (platform) => {
    const info = platformMap.get(platform)
    const [lastSuccessResult, lastErrorResult] = await Promise.all([
      supabase
        .from('publish_logs')
        .select('attempted_at, connected_accounts!inner(platform)')
        .eq('status', 'published')
        .eq('connected_accounts.platform', platform)
        .order('attempted_at', { ascending: false })
        .limit(1),
      supabase
        .from('publish_logs')
        .select('error_message, connected_accounts!inner(platform)')
        .eq('status', 'failed')
        .eq('connected_accounts.platform', platform)
        .order('attempted_at', { ascending: false })
        .limit(1),
    ])
    info.lastSuccess = lastSuccessResult.data?.[0]?.attempted_at || null
    info.lastError = lastErrorResult.data?.[0]?.error_message || null
  }))

  const deadRows = (deadJobs.data || []) as any[]
  const deadJobsList = deadRows.map((r) => ({
    id: r.id,
    contentTitle: r.content?.title || 'Untitled',
    platform: r.content?.platform || 'unknown',
    error: r.error_message,
    retryCount: 0,
    lastAttempt: r.attempted_at,
  }))

  const webhookRows = (recentWebhooks.data || []) as any[]
  const webhookList = webhookRows.map((r) => ({
    id: r.id,
    eventType: r.event_type,
    direction: r.direction,
    status: r.status,
    createdAt: r.created_at,
  }))

  return {
    queueOverview: { queued, publishing, publishedToday, failedToday, successRate },
    platformHealth: Array.from(platformMap.values()),
    deadJobs: deadJobsList,
    recentWebhooks: webhookList,
  }
}
