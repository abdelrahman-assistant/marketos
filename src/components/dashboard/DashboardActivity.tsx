'use client'

import { History } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import type { DashboardActivityItem } from '@/lib/actions/dashboard'
import { useI18n } from '@/components/I18nProvider'


const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  draft: { label: 'Draft', color: 'bg-[var(--color-surface-secondary)] text-[var(--color-text-muted)]' },
  scheduled: { label: 'Scheduled', color: 'bg-[var(--color-info)]/10 text-[var(--color-info)]' },
  published: { label: 'Published', color: 'bg-[var(--color-success)]/10 text-[var(--color-success)]' },
}

export function DashboardActivity({ items }: { items: DashboardActivityItem[] }) {
  const { t } = useI18n()
  const today = new Date().toDateString()

  const formatted = items.map((item) => {
    const date = new Date(item.timestamp)
    const timeAgo =
      date.toDateString() === today
        ? date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
        : date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
    return { ...item, timeAgo }
  })

  return (
    <Card className="h-full">
      <h3 className="mb-4 text-sm font-semibold text-[var(--color-text-primary)]">
        {t('Recent Activity')}
      </h3>
      {formatted.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-10 text-center">
          <History className="h-6 w-6 text-[var(--color-text-muted)]" />
          <p className="text-xs text-[var(--color-text-muted)]">
            {t('No activity yet')}
          </p>
        </div>
      ) : (
        <ul className="space-y-1">
          {formatted.map((item) => {
            const status = STATUS_LABELS[item.type] ?? { label: item.type, color: 'bg-[var(--color-surface-secondary)] text-[var(--color-text-muted)]' }
            return (
              <li
                key={item.id}
                className="flex items-center justify-between gap-3 rounded-[var(--radius-md)] px-3 py-2.5 transition-colors hover:bg-[var(--color-surface-secondary)]"
              >
                <span className="min-w-0 truncate text-sm font-medium text-[var(--color-text-primary)]">
                  {item.title}
                </span>
                <span className="flex shrink-0 items-center gap-2">
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${status.color}`}>
                    {t(status.label)}
                  </span>
                  <span className="text-xs tabular-nums text-[var(--color-text-muted)]">
                    {item.timeAgo}
                  </span>
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </Card>
  )
}