'use client'

import { useState, useEffect, useCallback } from 'react'
import { AnalyticsOverviewCards } from '@/components/AnalyticsOverviewCards'
import { AnalyticsPlatformBreakdown } from '@/components/AnalyticsPlatformBreakdown'
import { AnalyticsTopContent } from '@/components/AnalyticsTopContent'
import { AnalyticsMonthlyTrends } from '@/components/AnalyticsMonthlyTrends'
import { AnalyticsAiInsights } from '@/components/AnalyticsAiInsights'
import { getAnalytics } from '@/lib/actions/analytics'
import type { AnalyticsData, DatePreset } from '@/lib/analytics/types'

const presets: { value: DatePreset; label: string }[] = [
  { value: 'thisMonth', label: 'This Month' },
  { value: 'lastMonth', label: 'Last Month' },
  { value: 'last3Months', label: 'Last 3 Months' },
  { value: 'allTime', label: 'All Time' },
]

interface InsightsClientProps {
  workspaceId: string
}

export function InsightsClient({ workspaceId }: InsightsClientProps) {
  const [data, setData] = useState<AnalyticsData | null>(null)
  const [loading, setLoading] = useState(true)
  const [preset, setPreset] = useState<DatePreset>('thisMonth')

  const fetchData = useCallback(async (p: DatePreset) => {
    setLoading(true)
    try {
      const result = await getAnalytics(workspaceId, p)
      setData(result)
    } catch {
      // silently fail
    } finally {
      setLoading(false)
    }
  }, [workspaceId])

  useEffect(() => {
    fetchData(preset)
  }, [preset, fetchData])

  return (
    <div className="space-y-8">
      {/* Date Range */}
      <div className="flex items-center gap-1 border border-[var(--color-border)] rounded-[var(--radius-md)] p-0.5 w-fit">
        {presets.map((p) => (
          <button
            key={p.value}
            onClick={() => setPreset(p.value)}
            className={`cursor-pointer text-xs px-3 py-1.5 rounded-[var(--radius-sm)] font-medium transition-colors ${
              preset === p.value
                ? 'bg-[var(--color-primary)] text-white'
                : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Overview Cards */}
      <section>
        <h2 className="text-sm font-semibold text-[var(--color-text-primary)] mb-4">Overview</h2>
        <AnalyticsOverviewCards data={data?.overview || null} loading={loading} />
      </section>

      <div className="grid lg:grid-cols-2 gap-8">
        {/* Platform Breakdown */}
        <section>
          <h2 className="text-sm font-semibold text-[var(--color-text-primary)] mb-4">Platforms</h2>
          <AnalyticsPlatformBreakdown data={data?.platformBreakdown || []} loading={loading} />
        </section>

        {/* Monthly Trends */}
        <section>
          <h2 className="text-sm font-semibold text-[var(--color-text-primary)] mb-4">Monthly Trends</h2>
          <AnalyticsMonthlyTrends data={data?.monthlyTrends || []} loading={loading} />
        </section>
      </div>

      {/* Top Content */}
      <section>
        <h2 className="text-sm font-semibold text-[var(--color-text-primary)] mb-4">Top Content</h2>
        <AnalyticsTopContent data={data?.topContent || []} loading={loading} />
      </section>

      {/* AI Insights */}
      <section>
        <h2 className="text-sm font-semibold text-[var(--color-text-primary)] mb-4">AI Insights</h2>
        <AnalyticsAiInsights workspaceId={workspaceId} />
      </section>
    </div>
  )
}
