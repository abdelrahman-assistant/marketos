import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import type { AnalyticsData, DatePreset, PlatformMetric, TopContentItem, MonthlyTrend } from './types'
import type { PublishLog, Content } from '@/types'

function getDateRange(preset: DatePreset) {
  const now = new Date()
  const end = now.toISOString()

  switch (preset) {
    case '7d': {
      const start = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
      return { start: start.toISOString(), end }
    }
    case '30d': {
      const start = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
      return { start: start.toISOString(), end }
    }
    case '90d': {
      const start = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000)
      return { start: start.toISOString(), end }
    }
    case 'allTime':
      return { start: '2020-01-01', end }
  }
}

function estimateReach(postCount: number, platform: string): number {
  const platformFactor: Record<string, number> = {
    facebook: 200,
    instagram: 350,
    linkedin: 100,
    twitter: 150,
  }
  const perPost = platformFactor[platform] || 150
  return postCount * perPost + postCount * 15
}

function estimateEngagement(postCount: number, platform: string): number {
  const platformFactor: Record<string, number> = {
    facebook: 20,
    instagram: 60,
    linkedin: 12,
    twitter: 25,
  }
  const perPost = platformFactor[platform] || 20
  return postCount * perPost + postCount * 3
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

  const [publishedRes, failedRes, allRes] = await Promise.all([
    supabase
      .from('publish_logs')
      .select('*, content:content_id(title, caption, platform)')
      .eq('status', 'published')
      .gte('published_at', start)
      .lte('published_at', end)
      .order('published_at', { ascending: false }),
    supabase
      .from('publish_logs')
      .select('*, content:content_id(platform)')
      .eq('status', 'failed')
      .gte('attempted_at', start)
      .lte('attempted_at', end),
    supabase
      .from('publish_logs')
      .select('published_at, status')
      .gte('attempted_at', '2020-01-01')
      .lte('attempted_at', end)
      .order('published_at', { ascending: true }),
  ])

  const publishedLogs = (publishedRes.data || []) as (PublishLog & { content: Pick<Content, 'title' | 'caption' | 'platform'> | null })[]
  const failedLogs = (failedRes.data || []) as (PublishLog & { content: Pick<Content, 'platform'> | null })[]
  const allLogs = (allRes.data || []) as Pick<PublishLog, 'published_at' | 'status'>[]

  const logMap = new Map<string, (PublishLog & { content: Pick<Content, 'title' | 'caption' | 'platform'> | null })[]>()
  for (const log of publishedLogs) {
    const key = log.content_id
    if (!logMap.has(key)) logMap.set(key, [])
    logMap.get(key)!.push(log)
  }

  const postMetrics: { contentId: string; title: string; platform: string; reach: number; engagement: number; postUrl: string | null }[] = []

  for (const [contentId, logs] of logMap) {
    const firstLog = logs[0]
    const title = firstLog?.content?.title || firstLog?.content?.caption || 'Untitled'
    const platform = firstLog?.content?.platform || 'facebook'
    const postUrl = firstLog?.platform_post_url || null
    const count = logs.length

    postMetrics.push({
      contentId,
      title,
      platform,
      reach: estimateReach(count, platform),
      engagement: estimateEngagement(count, platform),
      postUrl,
    })
  }

  const totalPublished = publishedLogs.length
  const totalReach = postMetrics.reduce((s, m) => s + m.reach, 0)
  const totalEngagement = postMetrics.reduce((s, m) => s + m.engagement, 0)

  const topPost = postMetrics.length > 0
    ? postMetrics.reduce((best, curr) => curr.engagement > best.engagement ? curr : best)
    : null

  const platformPublishedMap = new Map<string, number>()
  for (const log of publishedLogs) {
    const platform = log.content?.platform || 'unknown'
    platformPublishedMap.set(platform, (platformPublishedMap.get(platform) || 0) + 1)
  }

  const platformFailedMap = new Map<string, number>()
  for (const log of failedLogs) {
    const platform = log.content?.platform || 'unknown'
    platformFailedMap.set(platform, (platformFailedMap.get(platform) || 0) + 1)
  }

  const allPlatforms = new Set([...platformPublishedMap.keys(), ...platformFailedMap.keys()])
  const platformBreakdown: PlatformMetric[] = []
  for (const platform of allPlatforms) {
    const pubCount = platformPublishedMap.get(platform) || 0
    const failCount = platformFailedMap.get(platform) || 0
    const total = pubCount + failCount
    platformBreakdown.push({
      platform,
      reach: estimateReach(pubCount, platform),
      engagement: estimateEngagement(pubCount, platform),
      postCount: pubCount,
      failedCount: failCount,
      successRate: total > 0 ? Math.round((pubCount / total) * 100) : 100,
    })
  }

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

  const monthMap = new Map<string, { reach: number; engagement: number; published: number }>()
  for (const log of allLogs) {
    if (!log.published_at) continue
    const d = new Date(log.published_at)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    const entry = monthMap.get(key) || { reach: 0, engagement: 0, published: 0 }
    entry.published += 1
    monthMap.set(key, entry)
  }

  const monthlyTrends: MonthlyTrend[] = []
  const now = new Date()
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    const label = d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' })
    const entry = monthMap.get(key)
    monthlyTrends.push({
      month: key,
      label,
      reach: entry ? entry.published * estimateReach(1, 'facebook') : 0,
      engagement: entry ? entry.published * estimateEngagement(1, 'facebook') : 0,
      published: entry?.published || 0,
    })
  }

  return {
    overview: {
      totalReach,
      totalEngagement,
      totalPublished,
      totalFailed: failedLogs.length,
      topPost: topPost ? { title: topPost.title, engagement: topPost.engagement } : null,
      bestPlatform: bestPlatform ? { platform: bestPlatform.platform, engagement: bestPlatform.engagement } : null,
    },
    platformBreakdown,
    topContent,
    monthlyTrends,
  }
}
