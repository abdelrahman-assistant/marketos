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
  const mapped: PublishingQueueItem[] = await Promise.all(rows.map(async (r) => {
    const content = r.content || {}
    const workspace = content.workspaces || {}
    const userEmail = await getUserEmail(workspace.owner_id)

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
  }))

  return { data: mapped, total: count || 0 }
}

export async function retryPublishing(itemId: string) {
  const { supabase, user } = await requirePlatformAdmin()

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
}

export async function retryBulkPublishing(itemIds: string[]) {
  const { supabase, user } = await requirePlatformAdmin()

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
}

export async function cancelPublishing(itemId: string) {
  const { supabase, user } = await requirePlatformAdmin()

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
}

export async function cancelBulkPublishing(itemIds: string[]) {
  const { supabase, user } = await requirePlatformAdmin()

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
}

export async function getPublishingHistory(
  params: PublishingHistoryListParams = {},
): Promise<{ data: PublishingHistoryItem[]; total: number }> {
  const { supabase } = await requirePlatformAdmin()

  const page = params.page || 1
  const pageSize = params.pageSize || 20
  const offset = (page - 1) * pageSize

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

  const { data, error, count } = await query

  if (error) throw new Error(error.message)

  const rows = (data || []) as any[]
  const mapped: PublishingHistoryItem[] = await Promise.all(rows.map(async (r) => {
    const content = r.content || {}
    const workspace = content.workspaces || {}
    const userEmail = await getUserEmail(workspace.owner_id)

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
  }))

  return { data: mapped, total: count || 0 }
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

async function getUserEmail(userId: string | null): Promise<string | null> {
  if (!userId) return null

  const adminClient = createAdminClient()

  const { data: user } = await adminClient.auth.admin.getUserById(userId)
  return user?.user?.email || null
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

  const [queueCounts, platformHealth, deadJobs, recentWebhooks] = await Promise.all([
    supabase.from('publish_logs').select('status, attempted_at'),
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

  const allLogs = queueCounts.data || []
  const queued = allLogs.filter((l) => l.status === 'queued').length
  const publishing = allLogs.filter((l) => l.status === 'publishing').length
  const publishedToday = allLogs.filter((l) => l.status === 'published' && new Date(l.attempted_at) >= today).length
  const failedToday = allLogs.filter((l) => l.status === 'failed' && new Date(l.attempted_at) >= today).length
  const totalToday = publishedToday + failedToday
  const successRate = totalToday > 0 ? Math.round((publishedToday / totalToday) * 100) : 100

  const connectedAccounts = (platformHealth.data || []) as any[]
  const platformMap = new Map<string, any>()

  for (const account of connectedAccounts) {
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

  const { data: allPubLogs } = await supabase
    .from('publish_logs')
    .select('status, error_message, attempted_at, connected_accounts!inner(platform)')

  const allPublishLogs = (allPubLogs || []) as any[]
  for (const [platform, info] of platformMap) {
    const platformLogs = allPublishLogs.filter(
      (l) => l.connected_accounts?.platform === platform
    )
    const successes = platformLogs.filter((l) => l.status === 'published')
    const failures = platformLogs.filter((l) => l.status === 'failed')

    if (successes.length > 0) {
      successes.sort((a, b) => new Date(b.attempted_at).getTime() - new Date(a.attempted_at).getTime())
      info.lastSuccess = successes[0].attempted_at
    }

    if (failures.length > 0) {
      failures.sort((a, b) => new Date(b.attempted_at).getTime() - new Date(a.attempted_at).getTime())
      info.lastError = failures[0].error_message
    }
  }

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
