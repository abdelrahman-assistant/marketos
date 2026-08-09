import { requireUser, requireWorkspaceAccess } from '@/lib/actions/auth'

export interface PlatformStats {
  platform: string
  published: number
  failed: number
}

export interface DailyPublish {
  date: string
  published: number
}

export interface RecentFailure {
  id: string
  title: string
  platform: string
  error: string
  attemptedAt: string
}

export interface PublishingAnalytics {
  totals: {
    published: number
    failed: number
    queued: number
    inProgress: number
    canceled: number
  }
  successRate: number
  avgTimeToPublishMin: number | null
  byPlatform: PlatformStats[]
  dailySeries: DailyPublish[]
  recentFailures: RecentFailure[]
}

const PLATFORM_LABELS: Record<string, string> = {
  facebook: 'Facebook',
  instagram: 'Instagram',
  x: 'X',
  tiktok: 'TikTok',
}

export async function getPublishingAnalytics(workspaceId: string): Promise<PublishingAnalytics> {
  await requireWorkspaceAccess(workspaceId, 'manager')
  const { supabase } = await requireUser()

  const { data: logs } = await supabase
    .from('publish_logs')
    .select(
      'id, status, attempted_at, error_message, content:content_id(id, title, platform, published_at)',
    )
    .eq('content.workspace_id', workspaceId)
    .limit(5000)

  const rows = (logs || []).filter(
    (log: { content: { id: string } | { id: string }[] | null }) =>
      log.content && Array.isArray(log.content) && log.content.length > 0,
  ) as Array<{
    id: string
    status: string
    attempted_at: string | null
    error_message: string | null
    content: Array<{
      id: string
      title: string
      platform: string
      published_at: string | null
    }>
  }>

  const totals = { published: 0, failed: 0, queued: 0, inProgress: 0, canceled: 0 }
  for (const log of rows) {
    const status = log.status as keyof typeof totals
    if (status in totals) totals[status]++
  }

  const decided = totals.published + totals.failed
  const successRate = decided > 0 ? Math.round((totals.published / decided) * 100) : 0

  const durations: number[] = []
  for (const log of rows) {
    if (log.status !== 'published') continue
    const content = log.content[0]
    const started = log.attempted_at ? new Date(log.attempted_at).getTime() : null
    const finished = content.published_at ? new Date(content.published_at).getTime() : null
    if (started && finished && finished >= started) {
      durations.push((finished - started) / 60000)
    }
  }
  const avgTimeToPublishMin =
    durations.length > 0
      ? Math.round((durations.reduce((a, b) => a + b, 0) / durations.length) * 10) / 10
      : null

  const byPlatformMap = new Map<string, PlatformStats>()
  for (const log of rows) {
    const platform = log.content[0].platform
    if (!byPlatformMap.has(platform)) {
      byPlatformMap.set(platform, { platform, published: 0, failed: 0 })
    }
    const stats = byPlatformMap.get(platform)!
    if (log.status === 'published') stats.published++
    if (log.status === 'failed') stats.failed++
  }
  const byPlatform = [...byPlatformMap.values()]

  const daily = new Map<string, number>()
  const today = new Date()
  for (let i = 13; i >= 0; i--) {
    const day = new Date(today)
    day.setHours(0, 0, 0, 0)
    day.setDate(day.getDate() - i)
    daily.set(day.toISOString().slice(0, 10), 0)
  }
  for (const log of rows) {
    if (log.status !== 'published') continue
    const day = log.attempted_at ? new Date(log.attempted_at) : null
    if (!day) continue
    const key = day.toISOString().slice(0, 10)
    if (daily.has(key)) daily.set(key, daily.get(key)! + 1)
  }
  const dailySeries: DailyPublish[] = [...daily.entries()].map(([date, published]) => ({
    date,
    published,
  }))

  const recentFailures: RecentFailure[] = rows
    .filter((log) => log.status === 'failed')
    .sort((a, b) => (b.attempted_at || '').localeCompare(a.attempted_at || ''))
    .slice(0, 10)
    .map((log) => ({
      id: log.id,
      title: log.content[0].title || 'Untitled',
      platform: PLATFORM_LABELS[log.content[0].platform] || log.content[0].platform,
      error: log.error_message || 'Unknown error',
      attemptedAt: log.attempted_at || '',
    }))

  return {
    totals,
    successRate,
    avgTimeToPublishMin,
    byPlatform,
    dailySeries,
    recentFailures,
  }
}
