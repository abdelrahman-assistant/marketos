'use client'

import { Skeleton } from '@/components/ui/Skeleton'
import { Trophy, Users } from 'lucide-react'
import type { TopConsumer } from '@/types/admin-ai-usage'

interface TopAiConsumersCardProps {
  title: string
  data: TopConsumer[]
  loading?: boolean
}

export function TopAiConsumersCard({ title, data, loading }: TopAiConsumersCardProps) {
  if (loading) {
    return (
      <div className="rounded-[var(--radius-lg)] bg-[var(--color-surface)] shadow-[var(--shadow-sm)] p-6 space-y-4">
        <Skeleton className="h-5 w-40" />
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-6 w-full" />
        ))}
      </div>
    )
  }

  if (!data || data.length === 0) {
    return (
      <div className="rounded-[var(--radius-lg)] bg-[var(--color-surface)] shadow-[var(--shadow-sm)] p-6">
        <h3 className="text-sm font-semibold text-[var(--color-text-primary)] mb-4">{title}</h3>
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <Users className="h-8 w-8 text-[var(--color-text-muted)] mb-2" />
          <p className="text-sm text-[var(--color-text-muted)]">No data yet</p>
          <p className="text-xs text-[var(--color-text-muted)] mt-1">Data will appear once AI features are used</p>
        </div>
      </div>
    )
  }

  return (
    <div className="rounded-[var(--radius-lg)] bg-[var(--color-surface)] shadow-[var(--shadow-sm)] p-6">
      <h3 className="text-sm font-semibold text-[var(--color-text-primary)] mb-4">{title}</h3>
      <div className="space-y-2">
        {data.map((item) => (
          <div
            key={item.id}
            className="flex items-center gap-3 py-2 px-3 rounded-[var(--radius-md)] hover:bg-[var(--color-surface-secondary)] transition-colors"
          >
            <span className={`flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold ${
              item.rank === 1 ? 'bg-yellow-100 text-yellow-700' :
              item.rank === 2 ? 'bg-gray-100 text-gray-600' :
              item.rank === 3 ? 'bg-orange-100 text-orange-700' :
              'bg-[var(--color-surface-secondary)] text-[var(--color-text-muted)]'
            }`}>
              {item.rank && item.rank <= 3 ? <Trophy className="h-3.5 w-3.5" /> : item.rank || '-'}
            </span>
            <div className="flex-1 min-w-0">
              <p className="text-sm text-[var(--color-text-primary)] truncate">{item.label}</p>
            </div>
            <div className="text-right">
              <p className="text-sm font-medium text-[var(--color-text-primary)]">{item.generations.toLocaleString()}</p>
              <p className="text-xs text-[var(--color-text-muted)]">{item.percentage}%</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
