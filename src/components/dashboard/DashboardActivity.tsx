'use client'

import Link from 'next/link'
import { FileText, ArrowUpRight, Activity } from 'lucide-react'
import { useEffect, useState } from 'react'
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

  // The relative label needs the visitor's clock and zone; the server's differ, so wait for mount.
  const [now, setNow] = useState<number | null>(null)
  useEffect(() => {
    const id = requestAnimationFrame(() => setNow(Date.now()))
    return () => cancelAnimationFrame(id)
  }, [])
  const rtf = new Intl.RelativeTimeFormat(isAr ? 'ar-EG-u-nu-latn' : 'en', { numeric: 'auto' })
  const rel = (iso: string, at: number) => {
    const sec = Math.round((Date.parse(iso) - at) / 1000)
    const a = Math.abs(sec)
    if (a < 3600) return rtf.format(Math.round(sec / 60), 'minute')
    if (a < 86400) return rtf.format(Math.round(sec / 3600), 'hour')
    return rtf.format(Math.round(sec / 86400), 'day')
  }
  const full = (iso: string) => new Date(iso).toLocaleDateString(isAr ? 'ar-EG-u-nu-latn' : 'en', { month: 'short', day: 'numeric', year: 'numeric' })
  const STATUS: Record<string, [string, string]> = {
    draft: ['Draft', '59,130,246'], in_review: ['In review', '245,158,11'], ready: ['Ready', '16,185,129'], approved: ['Approved', '16,185,129'],
    scheduled: ['Scheduled', '168,85,247'], published: ['Published', '34,197,94'],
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
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white" style={{ background: `rgb(${(STATUS[item.type] ?? ['', '99,102,241'])[1]})` }}>
                      <FileText className="h-4 w-4" />
                    </span>
                    <div className="flex flex-col min-w-0">
                      <span className="truncate text-sm font-semibold text-[var(--color-text-primary)]" dir="auto">{item.title}</span>
                      <span className="text-[11px] font-medium text-[var(--color-text-muted)]">{now !== null ? `${t('Updated')} ${rel(item.timestamp, now)} · ${full(item.timestamp)}` : ''}</span>
                    </div>
                  </div>
                  {STATUS[item.type] && (
                    <span className="ms-3 shrink-0 rounded-full px-3 py-1 text-xs font-semibold" style={{ background: `rgba(${STATUS[item.type][1]},0.14)`, color: `rgb(${STATUS[item.type][1]})` }}>{t(STATUS[item.type][0])}</span>
                  )}
                </Link>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
