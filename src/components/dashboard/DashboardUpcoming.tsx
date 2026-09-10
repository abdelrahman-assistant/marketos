'use client'

import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import type { DashboardUpcomingItem } from '@/lib/actions/dashboard'
import { useI18n } from '@/components/I18nProvider'

interface DashboardUpcomingProps {
  items: DashboardUpcomingItem[]
  workspaceId?: string
}

export function DashboardUpcoming({ items, workspaceId }: DashboardUpcomingProps) {
  const { t, lang } = useI18n()
  const isAr = lang === 'ar'
  const baseUrl = workspaceId ? `/workspace/${workspaceId}` : ''

  const formatDueDate = (dateStr: string) => {
    const due = new Date(dateStr)
    const now = new Date()
    const diffMs = due.getTime() - now.getTime()
    const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24))

    if (diffDays < 0) return isAr ? 'متأخر' : 'Overdue'
    if (diffDays === 0) return isAr ? 'اليوم' : 'Today'
    if (diffDays === 1) return isAr ? 'غداً' : 'Tomorrow'

    return due.toLocaleDateString(isAr ? 'ar-SA' : 'en-US', {
      month: 'short',
      day: 'numeric',
    })
  }

  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-xs">
      {/* Header */}
      <div className="flex items-center justify-between pb-3.5 mb-2 border-b border-[var(--color-border)]">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
          {t('Upcoming Deadlines')}
        </span>

        {workspaceId && (
          <Link
            href={`${baseUrl}/calendar`}
            className="inline-flex items-center gap-0.5 text-xs font-medium text-[var(--color-primary)] hover:underline shrink-0"
          >
            <span>{t('Calendar')}</span>
            <ArrowUpRight className="h-3 w-3" />
          </Link>
        )}
      </div>

      {/* Simple List — date badge + item name + type pill */}
      {items.length === 0 ? (
        <div className="py-8 text-center text-xs text-[var(--color-text-muted)]">
          {t('No upcoming deadlines scheduled.')}
        </div>
      ) : (
        <div className="divide-y divide-[var(--color-border)]">
          {items.map((item) => {
            const isTask = item.type === 'task'
            const linkTarget = isTask ? `${baseUrl}/tasks` : `${baseUrl}/content/${item.id}`
            const dateBadge = formatDueDate(item.due_date)

            return (
              <div
                key={item.id}
                className="flex items-center justify-between py-2.5 first:pt-1 last:pb-1 gap-3"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {/* Date badge */}
                  <span className="shrink-0 px-2 py-0.5 rounded-[var(--radius-sm)] bg-[var(--color-surface-secondary)] border border-[var(--color-border)]/60 text-[10px] font-semibold text-[var(--color-text-muted)] tabular-nums">
                    {dateBadge}
                  </span>

                  {/* Item name */}
                  <Link
                    href={workspaceId ? linkTarget : '#'}
                    className="truncate text-xs font-medium text-[var(--color-text-primary)] hover:text-[var(--color-primary)] transition-colors"
                  >
                    {item.title}
                  </Link>
                </div>

                {/* Type pill */}
                <span className="shrink-0 px-2 py-0.5 rounded-full text-[10px] font-semibold capitalize bg-[var(--color-surface-secondary)] border border-[var(--color-border)]/60 text-[var(--color-text-secondary)]">
                  {isTask ? t('Task') : t('Content')}
                </span>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
