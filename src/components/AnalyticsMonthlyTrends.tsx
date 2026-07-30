'use client'

import { useState } from 'react'
import { Skeleton } from '@/components/ui/Skeleton'
import type { MonthlyTrend } from '@/lib/analytics/types'

function formatNum(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`
  return n.toLocaleString()
}

interface AnalyticsMonthlyTrendsProps {
  data: MonthlyTrend[]
  loading?: boolean
}

export function AnalyticsMonthlyTrends({ data, loading }: AnalyticsMonthlyTrendsProps) {
  const [metric, setMetric] = useState<'reach' | 'engagement'>('reach')

  if (loading) {
    return (
      <div>
        <Skeleton className="h-8 w-32 mb-4" />
        <Skeleton className="h-48 w-full rounded-[var(--radius-lg)]" />
      </div>
    )
  }

  if (data.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-8 border border-dashed border-[var(--color-border)] rounded-[var(--radius-lg)]">
        <p className="text-sm text-[var(--color-text-muted)]">No trend data yet</p>
      </div>
    )
  }

  const maxValue = Math.max(...data.map((d) => d[metric]))

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-1 border border-[var(--color-border)] rounded-[var(--radius-md)] p-0.5">
          <button
            onClick={() => setMetric('reach')}
            className={`cursor-pointer text-xs px-3 py-1 rounded-[var(--radius-sm)] font-medium transition-colors ${
              metric === 'reach'
                ? 'bg-[var(--color-primary)] text-white'
                : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
            }`}
          >
            Reach
          </button>
          <button
            onClick={() => setMetric('engagement')}
            className={`cursor-pointer text-xs px-3 py-1 rounded-[var(--radius-sm)] font-medium transition-colors ${
              metric === 'engagement'
                ? 'bg-[var(--color-primary)] text-white'
                : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
            }`}
          >
            Engagement
          </button>
        </div>
      </div>

      <div className="flex items-end gap-1.5 h-48">
        {data.map((month) => {
          const value = month[metric]
          const pct = maxValue > 0 ? (value / maxValue) * 100 : 0
          const prevIndex = data.indexOf(month) - 1
          const prevValue = prevIndex >= 0 ? data[prevIndex][metric] : value
          const change = prevValue > 0 ? ((value - prevValue) / prevValue) * 100 : 0

          return (
            <div key={month.month} className="flex-1 flex flex-col items-center gap-1 group relative">
              <div className="relative w-full flex justify-center">
                <div
                  className="w-full rounded-t-[var(--radius-sm)] transition-all duration-300"
                  style={{
                    height: `${Math.max(pct, 2)}%`,
                    backgroundColor: metric === 'reach'
                      ? 'var(--color-info)'
                      : 'var(--color-success)',
                    opacity: 0.8,
                  }}
                />
              </div>

              <div className="opacity-0 group-hover:opacity-100 transition-opacity absolute -top-10 left-1/2 -translate-x-1/2 bg-[var(--color-text-primary)] text-[var(--color-surface)] text-[10px] px-2 py-0.5 rounded whitespace-nowrap pointer-events-none z-10">
                {formatNum(value)}{month.published > 0 ? ` · ${month.published} posts` : ''}
              </div>

              <div className="flex items-center gap-0.5">
                {change !== 0 && (
                  <span className={`text-[10px] ${change > 0 ? 'text-[var(--color-success)]' : 'text-[var(--color-danger)]'}`}>
                    {change > 0 ? '↑' : '↓'}
                  </span>
                )}
              </div>

              <span className="text-[10px] text-[var(--color-text-muted)] writing-mode-vertical hidden sm:block">
                {month.label}
              </span>
            </div>
          )
        })}
      </div>

      <div className="flex justify-center mt-2 sm:hidden">
        <div className="flex gap-3 text-[10px] text-[var(--color-text-muted)]">
          {data.filter((_, i) => i % 3 === 0).map((m) => (
            <span key={m.month}>{m.label}</span>
          ))}
        </div>
      </div>
    </div>
  )
}
