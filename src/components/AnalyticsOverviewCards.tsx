'use client'

import { TrendingUp, Users, ThumbsUp, Award, BarChart3, AlertTriangle } from 'lucide-react'
import { Skeleton } from '@/components/ui/Skeleton'
import type { AnalyticsOverview } from '@/lib/analytics/types'

function formatNum(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`
  return n.toLocaleString()
}

interface AnalyticsOverviewCardsProps {
  data: AnalyticsOverview | null
  loading?: boolean
}

export function AnalyticsOverviewCards({ data, loading }: AnalyticsOverviewCardsProps) {
  if (loading) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-28 rounded-[var(--radius-lg)]" />
        ))}
      </div>
    )
  }

  if (!data) {
    return (
      <div className="flex flex-col items-center justify-center py-12 border border-dashed border-[var(--color-border)] rounded-[var(--radius-lg)]">
        <BarChart3 className="h-8 w-8 text-[var(--color-text-muted)] mb-2" />
        <p className="text-sm text-[var(--color-text-muted)]">Publish your first post to see analytics</p>
      </div>
    )
  }

  const cards = [
    {
      label: 'Total Reach',
      value: formatNum(data.totalReach),
      icon: Users,
      color: 'text-[var(--color-info)]',
      bg: 'bg-[var(--color-info)]/10',
    },
    {
      label: 'Total Engagement',
      value: formatNum(data.totalEngagement),
      icon: ThumbsUp,
      color: 'text-[var(--color-success)]',
      bg: 'bg-[var(--color-success)]/10',
    },
    {
      label: 'Published',
      value: formatNum(data.totalPublished),
      icon: Award,
      color: 'text-[var(--color-warning)]',
      bg: 'bg-[var(--color-warning)]/10',
      sub: data.totalFailed > 0 ? `${formatNum(data.totalFailed)} failed` : undefined,
    },
    {
      label: 'Top Post',
      value: data.topPost?.title || '—',
      icon: Award,
      color: 'text-[var(--color-primary)]',
      bg: 'bg-[var(--color-primary)]/10',
      sub: data.topPost ? `${formatNum(data.topPost.engagement)} engagements` : undefined,
    },
    {
      label: 'Best Platform',
      value: data.bestPlatform?.platform ? data.bestPlatform.platform.charAt(0).toUpperCase() + data.bestPlatform.platform.slice(1) : '—',
      icon: TrendingUp,
      color: 'text-[var(--color-primary)]',
      bg: 'bg-[var(--color-primary)]/10',
      sub: data.bestPlatform ? `${formatNum(data.bestPlatform.engagement)} engagements` : undefined,
    },
  ]

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
      {cards.map((card) => {
        const Icon = card.icon
        return (
          <div key={card.label} className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
            <div className="flex items-center gap-3 mb-3">
              <div className={`rounded-[var(--radius-md)] p-2 ${card.bg}`}>
                <Icon className={`h-4 w-4 ${card.color}`} />
              </div>
              <span className="text-xs font-medium text-[var(--color-text-muted)]">{card.label}</span>
            </div>
            <p className="text-lg font-bold text-[var(--color-text-primary)] truncate">{card.value}</p>
            {card.sub && (
              <p className="text-xs text-[var(--color-text-danger)] mt-0.5">{card.sub}</p>
            )}
          </div>
        )
      })}
    </div>
  )
}
