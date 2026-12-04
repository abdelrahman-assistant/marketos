'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowUpRight, CalendarDays, FileText, CheckSquare } from 'lucide-react'
import type { DashboardUpcomingItem } from '@/lib/actions/dashboard'
import { useI18n } from '@/components/I18nProvider'

interface DashboardUpcomingProps {
  items: DashboardUpcomingItem[]
  workspaceId?: string
}

export function DashboardUpcoming({ items: allItems, workspaceId }: DashboardUpcomingProps) {
  // "Today"/"Tomorrow"/"Overdue" depend on the visitor's date; compute them after mount so the
  // server's date does not have to match.
  const [mounted, setMounted] = useState(false)
  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true))
    return () => cancelAnimationFrame(id)
  }, [])

  const items = allItems.filter((i) => i.type !== 'task')
  const { t, lang } = useI18n()
  const isAr = lang === 'ar'
  const baseUrl = workspaceId ? `/workspace/${workspaceId}` : ''

  const formatDueDate = (dateStr: string) => {
    const due = new Date(dateStr)
    const now = new Date()
    const diffMs = due.getTime() - now.getTime()
    const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24))

    if (diffDays < 0) return { label: isAr ? t('متأخر') : 'Overdue', color: 'text-red-600 bg-red-500/10 border-red-500/20' }
    if (diffDays === 0) return { label: isAr ? t('اليوم') : 'Today', color: 'text-amber-600 bg-amber-500/10 border-amber-500/20' }
    if (diffDays === 1) return { label: isAr ? t('غداً') : 'Tomorrow', color: 'text-[var(--color-primary)] bg-[var(--color-primary)]/10 border-[var(--color-primary)]/20' }

    return { 
      label: due.toLocaleDateString(isAr ? 'ar-SA' : 'en-US', { month: 'short', day: 'numeric' }), 
      color: 'text-[var(--color-text-secondary)] bg-[var(--color-surface-secondary)] border-[var(--color-border)]/60' 
    }
  }

  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-xs overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between p-5 border-b border-[var(--color-border)] bg-[var(--color-surface-secondary)]/30">
        <div className="flex items-center gap-2 text-[var(--color-text-primary)]">
          <CalendarDays className="w-4 h-4 text-indigo-500" />
          <h3 className="text-sm font-bold tracking-tight">
            {t('Upcoming Deadlines')}
          </h3>
        </div>

        {workspaceId && (
          <Link
            href={`${baseUrl}/calendar`}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-primary)] hover:text-[var(--color-primary-hover)] transition-colors shrink-0"
          >
            <span>{t('Calendar')}</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        )}
      </div>

      {/* List */}
      <div className="p-2 sm:p-3">
        {items.length === 0 ? (
          <div className="py-10 flex flex-col items-center justify-center text-center text-xs text-[var(--color-text-muted)]">
            <div className="w-10 h-10 rounded-full bg-[var(--color-surface-secondary)] flex items-center justify-center mb-3">
              <CalendarDays className="w-4 h-4 opacity-40" />
            </div>
            {t('No upcoming deadlines scheduled.')}
          </div>
        ) : (
          <div className="flex flex-col gap-1">
            {items.map((item) => {
              const isTask = item.type === 'task'
              const linkTarget = isTask ? `${baseUrl}/tasks` : `${baseUrl}/content/${item.id}`
              const dateBadge = formatDueDate(item.due_date)

              return (
                <Link
                  key={item.id}
                  href={workspaceId ? linkTarget : '#'}
                  className="group flex flex-col gap-2 p-3 rounded-[var(--radius-md)] hover:bg-[var(--color-surface-secondary)] transition-all border border-transparent hover:border-[var(--color-border)]/50"
                >
                  <div className="flex items-center justify-between min-w-0 w-full gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${isTask ? 'bg-indigo-500/10 text-indigo-500' : 'bg-amber-500/10 text-amber-500'}`}>
                        {isTask ? <CheckSquare className="h-3.5 w-3.5" /> : <FileText className="h-3.5 w-3.5" />}
                      </span>
                      <span className="truncate text-sm font-semibold text-[var(--color-text-primary)] group-hover:text-[var(--color-primary)] transition-colors">
                        {item.title}
                      </span>
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between ps-9.5">
                    {mounted && (
                      <span className={`shrink-0 px-2.5 py-0.5 rounded-[var(--radius-sm)] border text-[10px] font-bold tabular-nums ${dateBadge.color}`}>
                        {dateBadge.label}
                      </span>
                    )}
                    
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                      {isTask ? t('Task') : t('Content')}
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
