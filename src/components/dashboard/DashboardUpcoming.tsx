'use client'

import Link from 'next/link'
import {
  CalendarClock,
  FileText,
  ClipboardList,
  ArrowUpRight,
  Plus,
  Calendar,
} from 'lucide-react'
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

  const getUrgency = (dateStr: string) => {
    const due = new Date(dateStr)
    const now = new Date()
    const diffMs = due.getTime() - now.getTime()
    const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24))

    if (diffDays < 0) {
      return { label: isAr ? 'متأخر' : 'Overdue', badge: 'bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/20' }
    }
    if (diffDays === 0) {
      return { label: isAr ? 'اليوم' : 'Today', badge: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/20 animate-pulse' }
    }
    if (diffDays === 1) {
      return { label: isAr ? 'غداً' : 'Tomorrow', badge: 'bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/20' }
    }
    return {
      label: due.toLocaleDateString(isAr ? 'ar-SA' : 'en-US', { month: 'short', day: 'numeric' }),
      badge: 'bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)] border-[var(--color-border)]',
    }
  }

  return (
    <div className="flex h-full flex-col justify-between rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-xs">
      <div>
        {/* Header */}
        <div className="mb-5 flex items-center justify-between border-b border-[var(--color-border)] pb-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--color-primary)]/10 text-[var(--color-primary)]">
              <CalendarClock className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-sm font-bold text-[var(--color-text-primary)]">
                {isAr ? 'المجدول والقادم قريباً' : 'Upcoming Deadlines & Schedule'}
              </h3>
              <p className="text-[11px] text-[var(--color-text-muted)]">
                {isAr ? 'أهم المهام والمنشورات المحددة بمواعيد نهائية قريبة' : 'Tasks and content items scheduled for release or completion'}
              </p>
            </div>
          </div>

          {workspaceId && (
            <Link
              href={`${baseUrl}/calendar`}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-primary)] hover:underline shrink-0"
            >
              <span>{isAr ? 'التقويم الكامل' : 'Full Calendar'}</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>

        {/* List of items */}
        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border)] bg-[var(--color-surface-secondary)]/30 py-12 text-center">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)] text-[var(--color-text-muted)]">
              <Calendar className="h-5 w-5 opacity-60" />
            </div>
            <p className="text-xs font-bold text-[var(--color-text-primary)]">
              {isAr ? 'لا توجد مواعيد أو منشورات قادمة' : 'No upcoming deadlines or scheduled content'}
            </p>
            <p className="mt-1 max-w-xs text-[11px] text-[var(--color-text-muted)]">
              {isAr
                ? 'جدول منشوراتك أو أنشئ مهام جديدة محددة بمواعيد لتظهر هنا تلقائياً.'
                : 'Plan your content calendar or assign tasks with due dates to track them here.'}
            </p>
            {workspaceId && (
              <Link
                href={`${baseUrl}/content/new`}
                className="mt-4 inline-flex items-center gap-1.5 rounded-[var(--radius-md)] bg-[var(--color-primary)] px-3 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-[var(--color-primary-hover)] transition-colors"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{isAr ? 'جدولة منشور جديد' : 'Schedule Content'}</span>
              </Link>
            )}
          </div>
        ) : (
          <div className="space-y-2.5">
            {items.map((item) => {
              const isTask = item.type === 'task'
              const urgency = getUrgency(item.due_date)
              const linkTarget = isTask
                ? `${baseUrl}/tasks`
                : `${baseUrl}/content/${item.id}`

              return (
                <div
                  key={item.id}
                  className="group flex items-center justify-between gap-3 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-3.5 transition-all duration-150 hover:border-[var(--color-primary)]/40 hover:bg-[var(--color-surface-secondary)]/50"
                >
                  <div className="flex items-center gap-3 overflow-hidden">
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                        isTask
                          ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400'
                          : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      {isTask ? <ClipboardList className="h-4 w-4" /> : <FileText className="h-4 w-4" />}
                    </span>

                    <div className="truncate">
                      <Link
                        href={workspaceId ? linkTarget : '#'}
                        className="truncate text-xs font-bold text-[var(--color-text-primary)] group-hover:text-[var(--color-primary)] transition-colors block"
                      >
                        {item.title}
                      </Link>
                      <span className="text-[10px] text-[var(--color-text-muted)]">
                        {isTask ? (isAr ? 'مهمة عمل' : 'Task') : (isAr ? 'منشور مجدول' : 'Scheduled post')}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${urgency.badge}`}
                    >
                      {urgency.label}
                    </span>

                    {workspaceId && (
                      <Link
                        href={linkTarget}
                        className="opacity-0 group-hover:opacity-100 p-1 text-[var(--color-text-muted)] hover:text-[var(--color-primary)] transition-opacity"
                      >
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
