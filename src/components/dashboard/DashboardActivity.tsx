'use client'

import Link from 'next/link'
import { FileText, ArrowUpRight, Activity } from 'lucide-react'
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
    <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-xs overflow-hidden flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between p-5 border-b border-[var(--color-border)] bg-[var(--color-surface-secondary)]/30">
        <div className="flex items-center gap-2 text-[var(--color-text-primary)]">
          <Activity className="w-4 h-4 text-[var(--color-primary)]" />
          <h3 className="text-sm font-bold tracking-tight">
            {t('Recent Activity')}
          </h3>
        </div>

        {workspaceId && (
          <Link
            href={`${baseUrl}/content`}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-primary)] hover:text-[var(--color-primary-hover)] transition-colors shrink-0"
          >
            <span>{t('View all')}</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        )}
      </div>

      {/* List */}
      <div className="flex-1 p-2 sm:p-3">
        {items.length === 0 ? (
          <div className="py-12 flex flex-col items-center justify-center text-center text-[13px] text-[var(--color-text-secondary)]">
            <div className="w-12 h-12 rounded-full border border-[var(--color-border)] bg-[var(--color-surface-secondary)] flex items-center justify-center mb-3">
              <Activity className="w-5 h-5 text-[var(--color-text-muted)]" />
            </div>
            {t('No recent activity recorded yet.')}
          </div>
        ) : (
          <div className="flex flex-col gap-1">
            {items.map((item) => {
              const targetUrl = workspaceId ? `${baseUrl}/content/${item.id}` : '#'

              return (
                <Link
                  key={item.id}
                  href={targetUrl}
                  className="group flex items-center justify-between p-3 rounded-[var(--radius-md)] hover:bg-[var(--color-surface-secondary)] transition-all"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary)]/10 text-[var(--color-primary)] group-hover:scale-110 transition-transform">
                      <FileText className="h-4 w-4" />
                    </span>
                    <div className="flex flex-col min-w-0">
                      <span className="truncate text-sm font-semibold text-[var(--color-text-primary)]">
                        {item.title}
                      </span>
                      <span className="text-[11px] font-medium text-[var(--color-text-muted)]">
                        {t('Updated')}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    <span className="text-xs font-medium text-[var(--color-text-secondary)] tabular-nums px-2.5 py-1 rounded-[var(--radius-sm)] bg-[var(--color-page)] border border-[var(--color-border)]/50 shadow-xs">
                      {formatTimestamp(item.timestamp)}
                    </span>
                  </div>
                </Link>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
