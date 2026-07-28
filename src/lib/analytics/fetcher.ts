import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import type { AnalyticsData, DatePreset, PlatformMetric, TopContentItem, MonthlyTrend } from './types'
import type { PublishLog, Content } from '@/types'

function getDateRange(preset: DatePreset) {
  const now = new Date()
  const end = now.toISOString()

  switch (preset) {
    case 'thisMonth': {
      const start = new Date(now.getFullYear(), now.getMonth(), 1)
      return { start: start.toISOString(), end }
    }
    case 'lastMonth': {
      const start = new Date(now.getFullYear(), now.getMonth() - 1, 1)
      const end = new Date(now.getFullYear(), now.getMonth(), 1)
      return { start: start.toISOString(), end: end.toISOString() }
    }
    case 'last3Months': {
      const start = new Date(now.getFullYear(), now.getMonth() - 3, 1)
      return { start: start.toISOString(), end }
    }
    case 'allTime':
      return { start: '2020-01-01', end }
  }
}

function randomMetric(base: number, variance = 0.3): number {
  const factor = 1 + (Math.random() - 0.5) * variance * 2
  return Math.max(0, Math.round(base * factor))
}

export async function fetchAnalytics(
  workspaceId: string,
  preset: DatePreset,
): Promise<AnalyticsData> {
  const supabase = createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  )

  const { start, end } = getDateRange(preset)

  const { data: logs } = await supabase
    .from('publish_logs')
    .select('*, content:content_id(title, platform)')
    .eq('status', 'published')
    .gte('published_at', start)
    .lte('published_at', end)
    .order('published_at', { ascending: false })

  const publishedLogs = (logs || []) as (PublishLog & { content: Pick<Content, 'title' | 'platform'> | null })[]

  const logMap = new Map<string, (PublishLog & { content: Pick<Content, 'title' | 'platform'> | null })[]>()
  for (const log of publishedLogs) {
    const key = log.content_id
    if (!logMap.has(key)) logMap.set(key, [])
    logMap.get(key)!.push(log)
  }

  const postMetrics: { contentId: string; title: string; platform: string; reach: number; engagement: number; postUrl: string | null }[] = []

  for (const [contentId, logs] of logMap) {
    const firstLog = logs[0]
    const title = firstLog?.content?.title || 'Untitled'
    const platform = firstLog?.content?.platform || 'facebook'
    const postUrl = firstLog?.platform_post_url || null

    const baseReach = randomMetric(500, 0.4) + logs.length * 50
    const baseEngagement = randomMetric(50, 0.4) + logs.length * 5

    postMetrics.push({ contentId, title, platform, reach: baseReach, engagement: baseEngagement, postUrl })
  }

  const totalReach = postMetrics.reduce((s, m) => s + m.reach, 0)
  const totalEngagement = postMetrics.reduce((s, m) => s + m.engagement, 0)

  const topPost = postMetrics.length > 0
    ? postMetrics.reduce((best, curr) => curr.engagement > best.engagement ? curr : best)
    : null

  const platformMap = new Map<string, { reach: number; engagement: number; count: number }>()
  for (const m of postMetrics) {
    const p = platformMap.get(m.platform) || { reach: 0, engagement: 0, count: 0 }
    p.reach += m.reach
    p.engagement += m.engagement
    p.count += 1
    platformMap.set(m.platform, p)
  }

  const platformBreakdown: PlatformMetric[] = Array.from(platformMap.entries()).map(([platform, data]) => ({
    platform,
    reach: data.reach,
    engagement: data.engagement,
    postCount: data.count,
  }))

  const bestPlatform = platformBreakdown.length > 0
    ? platformBreakdown.reduce((best, curr) => curr.engagement > best.engagement ? curr : best)
    : null

  const topContent: TopContentItem[] = postMetrics
    .sort((a, b) => b.engagement - a.engagement)
    .slice(0, 10)
    .map((m) => ({
      id: m.contentId,
      title: m.title,
      platform: m.platform,
      reach: m.reach,
      engagement: m.engagement,
      postUrl: m.postUrl,
    }))

  const monthlyTrends: MonthlyTrend[] = []
  for (let i = 11; i >= 0; i--) {
    const d = new Date()
    d.setMonth(d.getMonth() - i)
    const monthLabel = d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' })
    const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    monthlyTrends.push({
      month: monthKey,
      label: monthLabel,
      reach: randomMetric(2000, 0.5),
      engagement: randomMetric(200, 0.5),
    })
  }

  return {
    overview: {
      totalReach,
      totalEngagement,
      topPost: topPost ? { title: topPost.title, engagement: topPost.engagement } : null,
      bestPlatform: bestPlatform ? { platform: bestPlatform.platform, engagement: bestPlatform.engagement } : null,
    },
    platformBreakdown,
    topContent,
    monthlyTrends,
  }
}
