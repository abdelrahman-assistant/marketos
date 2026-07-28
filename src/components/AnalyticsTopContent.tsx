'use client'

import { ExternalLink } from 'lucide-react'
import { Skeleton } from '@/components/ui/Skeleton'
import { getPlatformColor, getPlatformLabel } from './PlatformSelector'
import type { TopContentItem } from '@/lib/analytics/types'

function formatNum(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`
  return n.toLocaleString()
}

interface AnalyticsTopContentProps {
  data: TopContentItem[]
  loading?: boolean
}

export function AnalyticsTopContent({ data, loading }: AnalyticsTopContentProps) {
  if (loading) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-12 rounded-[var(--radius-md)]" />
        ))}
      </div>
    )
  }

  if (data.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-8 border border-dashed border-[var(--color-border)] rounded-[var(--radius-lg)]">
        <p className="text-sm text-[var(--color-text-muted)]">No published posts yet</p>
      </div>
    )
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-[var(--color-border)]">
            <th className="text-left py-2 pr-3 text-xs font-medium text-[var(--color-text-muted)]">#</th>
            <th className="text-left py-2 pr-3 text-xs font-medium text-[var(--color-text-muted)]">Title</th>
            <th className="text-left py-2 pr-3 text-xs font-medium text-[var(--color-text-muted)]">Platform</th>
            <th className="text-right py-2 pr-3 text-xs font-medium text-[var(--color-text-muted)]">Reach</th>
            <th className="text-right py-2 pr-3 text-xs font-medium text-[var(--color-text-muted)]">Engagement</th>
            <th className="text-right py-2 text-xs font-medium text-[var(--color-text-muted)]"></th>
          </tr>
        </thead>
        <tbody>
          {data.map((item, i) => (
            <tr key={item.id} className="border-b border-[var(--color-border)] last:border-0 hover:bg-[var(--color-surface-secondary)]/50 transition-colors">
              <td className="py-2.5 pr-3 text-xs text-[var(--color-text-muted)]">{i + 1}</td>
              <td className="py-2.5 pr-3 max-w-[200px]">
                <p className="text-sm text-[var(--color-text-primary)] truncate">{item.title}</p>
              </td>
              <td className="py-2.5 pr-3">
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: getPlatformColor(item.platform) }} />
                  <span className="text-xs text-[var(--color-text-secondary)]">{getPlatformLabel(item.platform)}</span>
                </div>
              </td>
              <td className="py-2.5 pr-3 text-right text-sm text-[var(--color-text-primary)]">{formatNum(item.reach)}</td>
              <td className="py-2.5 pr-3 text-right text-sm font-medium text-[var(--color-text-primary)]">{formatNum(item.engagement)}</td>
              <td className="py-2.5 text-right">
                {item.postUrl && (
                  <a
                    href={item.postUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] transition-colors"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
