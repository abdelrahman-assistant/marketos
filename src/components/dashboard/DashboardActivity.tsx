'use client'

import Link from 'next/link'
import { FileText, ArrowUpRight } from 'lucide-react'
import type { DashboardActivityItem } from '@/lib/actions/dashboard'
import { useI18n } from '@/components/I18nProvider'

interface DashboardActivityProps {
  items: DashboardActivityItem[]
  workspaceId?: string
}

export function DashboardActivity({ items, workspaceId }: DashboardActivityProps) {
  const { t, lang } = useI18n()
  const isAr = lang === 'ar'
  const baseUrl = workspaceId ? `/workspace/${workspaceId}` : ''

  const formatTimestamp = (iso: string) => {
    const d = new Date(iso)
    const now = new Date()
    const isToday = d.toDateString() === now.toDateString()

    if (isToday) {
      return isAr
        ? `اليوم، ${d.toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })}`
        : `Today, ${d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`
    }

    return d.toLocaleDateString(isAr ? 'ar-SA' : 'en-US', {
      month: 'short',
      day: 'numeric',
    })
  }

  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-xs">
      {/* Header */}
      <div className="flex items-center justify-between pb-3.5 mb-2 border-b border-[var(--color-border)]">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
          {t('Recent Activity')}
        </span>

        {workspaceId && (
          <Link
            href={`${baseUrl}/content`}
            className="inline-flex items-center gap-0.5 text-xs font-medium text-[var(--color-primary)] hover:underline shrink-0"
          >
            <span>{t('View all')}</span>
            <ArrowUpRight className="h-3 w-3" />
          </Link>
        )}
      </div>

      {/* Simple List — icon + item name + timestamp, no cards per item */}
      {items.length === 0 ? (
        <div className="py-8 text-center text-xs text-[var(--color-text-muted)]">
          {t('No recent activity recorded yet.')}
        </div>
      ) : (
        <div className="divide-y divide-[var(--color-border)]">
          {items.map((item) => {
            const targetUrl = workspaceId ? `${baseUrl}/content/${item.id}` : '#'

            return (
              <div
                key={item.id}
                className="flex items-center justify-between py-2.5 first:pt-1 last:pb-1 gap-3"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--color-surface-secondary)] text-[var(--color-text-muted)]">
                    <FileText className="h-3.5 w-3.5" />
                  </span>
                  <Link
                    href={targetUrl}
                    className="truncate text-xs font-medium text-[var(--color-text-primary)] hover:text-[var(--color-primary)] transition-colors"
                  >
                    {item.title}
                  </Link>
                </div>

                <span className="text-[11px] text-[var(--color-text-muted)] tabular-nums shrink-0">
                  {formatTimestamp(item.timestamp)}
                </span>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
