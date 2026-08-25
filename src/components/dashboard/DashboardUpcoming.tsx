'use client'

import { CalendarX2 } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import type { DashboardUpcomingItem } from '@/lib/actions/dashboard'
import { useI18n } from '@/components/I18nProvider'


export function DashboardUpcoming({
  items,
}: {
  items: DashboardUpcomingItem[]
}) {
  const { t } = useI18n()
  return (
    <Card className="h-full">
      <h3 className="mb-4 text-sm font-semibold text-[var(--color-text-primary)]">
        {t('Upcoming')}
      </h3>
      {items.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-10 text-center">
          <CalendarX2 className="h-6 w-6 text-[var(--color-text-muted)]" />
          <p className="text-xs text-[var(--color-text-muted)]">
            {t('Nothing scheduled yet')}
          </p>
        </div>
      ) : (
        <ul className="space-y-1">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex items-center justify-between rounded-[var(--radius-md)] px-3 py-2.5 transition-colors hover:bg-[var(--color-surface-secondary)]"
            >
              <span className="min-w-0 truncate pr-3 text-sm font-medium text-[var(--color-text-primary)]">{item.title}</span>
              <span className="shrink-0 text-xs tabular-nums text-[var(--color-text-muted)]">
                {new Date(item.due_date).toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                })}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}