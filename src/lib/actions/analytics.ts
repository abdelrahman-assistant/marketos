'use server'

import { requireWorkspaceOwner } from '@/lib/actions/auth'
import { fetchAnalytics } from '@/lib/analytics/fetcher'
import { generateAiWithLimit } from '@/lib/actions/billing'
import { getStrategy } from '@/lib/actions/strategy'
import type { DatePreset } from '@/lib/analytics/types'

export async function getAnalytics(workspaceId: string, preset: DatePreset) {
  await requireWorkspaceOwner(workspaceId)
  return fetchAnalytics(workspaceId, preset)
}

function generateMockInsights(analytics: Awaited<ReturnType<typeof fetchAnalytics>>): string[] {
  const insights: string[] = []
  const { overview, platformBreakdown, topContent } = analytics

  if (overview.totalPublished === 0) {
    return ['Publish your first post to start seeing performance insights.']
  }

  if (overview.totalEngagement > 0 && overview.totalReach > 0) {
    const rate = Math.round((overview.totalEngagement / overview.totalReach) * 100)
    insights.push(
      `Your overall engagement rate is ${rate}%. ${rate > 5 ? 'This is above average — keep up the great work!' : 'Consider experimenting with different content formats to improve engagement.'}`,
    )
  }

  if (platformBreakdown.length > 1) {
    const sorted = [...platformBreakdown].sort((a, b) => b.engagement / Math.max(b.postCount, 1) - a.engagement / Math.max(a.postCount, 1))
    const best = sorted[0]
    insights.push(
      `${best.platform.charAt(0).toUpperCase() + best.platform.slice(1)} has your highest engagement per post. Consider increasing your publishing frequency on this platform.`,
    )
  }

  if (topContent.length > 0) {
    insights.push(
      `Your top post "${topContent[0].title}" received ${topContent[0].engagement} engagements. Analyze what made it perform well and apply those patterns to future content.`,
    )
  }

  if (overview.totalFailed > 0) {
    insights.push(
      `${overview.totalFailed} post${overview.totalFailed > 1 ? 's' : ''} failed to publish. Check your connected account credentials and platform limits.`,
    )
  }

  return insights.length > 0 ? insights : ['Not enough data to generate insights yet.']
}

export async function generateAnalyticsInsights(workspaceId: string) {
  const { supabase, user } = await requireWorkspaceOwner(workspaceId)

  const strategy = await getStrategy(workspaceId)

  const brandContext = strategy?.is_complete
    ? [
        strategy.brand_name && `Brand: ${strategy.brand_name}`,
        strategy.industry && `Industry: ${strategy.industry}`,
        strategy.description && `About: ${strategy.description}`,
      ].filter(Boolean).join('\n')
    : 'No strategy configured'

  const analytics = await fetchAnalytics(workspaceId, 'allTime')

  const dataSummary = [
    `Total reach: ${analytics.overview.totalReach}`,
    `Total engagement: ${analytics.overview.totalEngagement}`,
    `Total published: ${analytics.overview.totalPublished}`,
    `Total failed: ${analytics.overview.totalFailed}`,
    analytics.overview.topPost && `Top post: "${analytics.overview.topPost.title}" (${analytics.overview.topPost.engagement} engagements)`,
    analytics.overview.bestPlatform && `Best platform: ${analytics.overview.bestPlatform.platform}`,
    `Platforms: ${analytics.platformBreakdown.map((p) => `${p.platform} (${p.postCount} posts, ${p.engagement} engagements, ${p.successRate}% success)`).join(', ')}`,
  ].filter(Boolean).join('\n')

  const { output, error } = await generateAiWithLimit({
    brandContext,
    contentDraft: dataSummary,
    title: 'Analytics Insights',
    platform: '',
    actionType: 'analytics',
    workspaceId,
  })

  if (error) {
    return { insights: generateMockInsights(analytics), error: null }
  }

  if (!output) return { insights: generateMockInsights(analytics), error: null }

  return { insights: output.suggestions, error: null }
}
