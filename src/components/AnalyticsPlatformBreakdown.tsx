'use client'

import { Skeleton } from '@/components/ui/Skeleton'
import { getPlatformLabel, getPlatformColor } from './PlatformSelector'
import type { PlatformMetric } from '@/lib/analytics/types'

function formatNum(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`
  return n.toLocaleString()
}

interface AnalyticsPlatformBreakdownProps {
  data: PlatformMetric[]
  loading?: boolean
}

export function AnalyticsPlatformBreakdown({ data, loading }: AnalyticsPlatformBreakdownProps) {
  if (loading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 2 }).map((_, i) => (
          <Skeleton key={i} className="h-28 rounded-[var(--radius-lg)]" />
        ))}
      </div>
    )
  }

  if (data.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-8 border border-dashed border-[var(--color-border)] rounded-[var(--radius-lg)]">
        <p className="text-sm text-[var(--color-text-muted)]">No platform data yet</p>
      </div>
    )
  }

  const maxEngagement = Math.max(...data.map((d) => d.engagement))

  return (
    <div className="space-y-3">
      {data.map((platform) => {
        const isBest = platform.engagement === maxEngagement

        return (
          <div
            key={platform.platform}
            className={`rounded-[var(--radius-lg)] border p-4 ${
              isBest
                ? 'border-[var(--color-primary)]/30 bg-[var(--color-primary)]/5'
                : 'border-[var(--color-border)] bg-[var(--color-surface)]'
            }`}
          >
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: getPlatformColor(platform.platform) }}
                />
                <span className="text-sm font-medium text-[var(--color-text-primary)] capitalize">
                  {getPlatformLabel(platform.platform)}
                </span>
                {isBest && (
                  <span className="text-xs text-[var(--color-primary)] font-medium">Best</span>
                )}
              </div>
              <span className="text-xs text-[var(--color-text-muted)]">{platform.postCount} published</span>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div>
                <p className="text-xs text-[var(--color-text-muted)] mb-0.5">Reach</p>
                <p className="text-sm font-semibold text-[var(--color-text-primary)]">{formatNum(platform.reach)}</p>
              </div>
              <div>
                <p className="text-xs text-[var(--color-text-muted)] mb-0.5">Engagement</p>
                <p className="text-sm font-semibold text-[var(--color-text-primary)]">{formatNum(platform.engagement)}</p>
              </div>
              <div>
                <p className="text-xs text-[var(--color-text-muted)] mb-0.5">Success rate</p>
                <p className={`text-sm font-semibold ${platform.successRate >= 80 ? 'text-[var(--color-success)]' : 'text-[var(--color-danger)]'}`}>
                  {platform.successRate}%
                </p>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
