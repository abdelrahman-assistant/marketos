export interface AnalyticsOverview {
  totalReach: number
  totalEngagement: number
  topPost: { title: string; engagement: number } | null
  bestPlatform: { platform: string; engagement: number } | null
}

export interface PlatformMetric {
  platform: string
  reach: number
  engagement: number
  postCount: number
}

export interface TopContentItem {
  id: string
  title: string
  platform: string
  reach: number
  engagement: number
  postUrl: string | null
}

export interface MonthlyTrend {
  month: string
  label: string
  reach: number
  engagement: number
}

export interface AnalyticsData {
  overview: AnalyticsOverview
  platformBreakdown: PlatformMetric[]
  topContent: TopContentItem[]
  monthlyTrends: MonthlyTrend[]
}

export type DatePreset = 'thisMonth' | 'lastMonth' | 'last3Months' | 'allTime'
