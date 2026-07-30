'use client'

import { Skeleton } from '@/components/ui/Skeleton'
import { BarChart3 } from 'lucide-react'

interface AiUsageChartProps {
  data: { date: string; count: number }[]
  title: string
  type: 'daily' | 'weekly' | 'monthly'
  loading?: boolean
}

export function AiUsageChart({ data, title, type, loading }: AiUsageChartProps) {
  if (loading) {
    return (
      <div className="rounded-[var(--radius-lg)] bg-[var(--color-surface)] shadow-[var(--shadow-sm)] p-6 space-y-4">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-40 w-full" />
      </div>
    )
  }

  if (!data || data.length === 0) {
    return (
      <div className="rounded-[var(--radius-lg)] bg-[var(--color-surface)] shadow-[var(--shadow-sm)] p-6">
        <h3 className="text-sm font-semibold text-[var(--color-text-primary)] mb-4">{title}</h3>
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <BarChart3 className="h-8 w-8 text-[var(--color-text-muted)] mb-2" />
          <p className="text-sm text-[var(--color-text-muted)]">No data for this period</p>
          <p className="text-xs text-[var(--color-text-muted)] mt-1">Data will appear once AI features are used</p>
        </div>
      </div>
    )
  }

  const maxCount = Math.max(...data.map((d) => d.count), 1)

  return (
    <div className="rounded-[var(--radius-lg)] bg-[var(--color-surface)] shadow-[var(--shadow-sm)] p-6">
      <h3 className="text-sm font-semibold text-[var(--color-text-primary)] mb-4">{title}</h3>
      <div className="flex items-end gap-1.5 h-40">
        {data.map((d) => {
          const pct = Math.max((d.count / maxCount) * 100, 2)
          return (
            <div
              key={d.date}
              className="flex-1 flex flex-col items-center group relative"
            >
              <div className="absolute bottom-full mb-2 hidden group-hover:block bg-[var(--color-surface-secondary)] text-[var(--color-text-primary)] text-xs px-2 py-1 rounded-[var(--radius-sm)] shadow whitespace-nowrap z-10">
                {d.count} generations
              </div>
              <div
                className="w-full rounded-t-sm bg-[var(--color-primary)]/70 hover:bg-[var(--color-primary)] transition-colors cursor-pointer"
                style={{ height: `${pct}%` }}
              />
              <span className="text-[10px] text-[var(--color-text-muted)] mt-1 truncate w-full text-center hidden sm:block">
                {formatLabel(d.date, type)}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function formatLabel(date: string, type: string): string {
  if (type === 'monthly') {
    const [y, m] = date.split('-')
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    return `${months[parseInt(m, 10) - 1]} ${y.slice(2)}`
  }
  if (type === 'weekly') {
    const d = new Date(date)
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  }
  const d = new Date(date)
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}
