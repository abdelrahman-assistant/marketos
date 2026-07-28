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
    analytics.overview.topPost && `Top post: "${analytics.overview.topPost.title}" (${analytics.overview.topPost.engagement} engagements)`,
    analytics.overview.bestPlatform && `Best platform: ${analytics.overview.bestPlatform.platform}`,
    `Platforms: ${analytics.platformBreakdown.map((p) => `${p.platform} (${p.postCount} posts, ${p.engagement} engagements)`).join(', ')}`,
  ].filter(Boolean).join('\n')

  const { output, error } = await generateAiWithLimit({
    brandContext,
    contentDraft: dataSummary,
    title: 'Analytics Insights',
    platform: '',
    actionType: 'analytics',
  })

  if (error) return { insights: null, error }
  if (!output) return { insights: [], error: null }

  return { insights: output.suggestions, error: null }
}
