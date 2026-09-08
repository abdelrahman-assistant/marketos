'use client'

import Link from 'next/link'
import { History, ArrowUpRight, Clock, Sparkles } from 'lucide-react'
import type { DashboardActivityItem } from '@/lib/actions/dashboard'
import { useI18n } from '@/components/I18nProvider'

interface DashboardActivityProps {
  items: DashboardActivityItem[]
  workspaceId?: string
}

const STATUS_CONFIG: Record<
  string,
  { labelAr: string; labelEn: string; badge: string; dot: string }
> = {
  draft: {
    labelAr: 'مسودة',
    labelEn: 'Draft',
    badge: 'bg-zinc-500/10 text-zinc-600 dark:text-zinc-400 border-zinc-500/20',
    dot: 'bg-zinc-400',
  },
  in_review: {
    labelAr: 'قيد المراجعة',
    labelEn: 'In Review',
    badge: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
    dot: 'bg-amber-500',
  },
  ready: {
    labelAr: 'جاهز للنشر',
    labelEn: 'Ready',
    badge: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
    dot: 'bg-emerald-500',
  },
  scheduled: {
    labelAr: 'مجدول',
    labelEn: 'Scheduled',
    badge: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20',
    dot: 'bg-blue-500',
  },
  published: {
    labelAr: 'تم النشر',
    labelEn: 'Published',
    badge: 'bg-teal-500/10 text-teal-600 dark:text-teal-400 border-teal-500/20',
    dot: 'bg-teal-500',
  },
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
    <div className="rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-xs">
      {/* Header */}
      <div className="mb-5 flex items-center justify-between border-b border-[var(--color-border)] pb-4">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--color-primary)]/10 text-[var(--color-primary)]">
            <History className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-sm font-bold text-[var(--color-text-primary)]">
              {isAr ? 'سجل النشاط والتحديثات الأخيرة' : 'Recent Activity & Timeline'}
            </h3>
            <p className="text-[11px] text-[var(--color-text-muted)]">
              {isAr ? 'آخر ما تم إنشاؤه أو تعديله في خط إنتاج المحتوى' : 'Recent content modifications and workflow progress'}
            </p>
          </div>
        </div>

        {workspaceId && (
          <Link
            href={`${baseUrl}/content`}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-primary)] hover:underline shrink-0"
          >
            <span>{isAr ? 'مستودع المحتوى' : 'All Content'}</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        )}
      </div>

      {/* Items */}
      {items.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--color-surface-secondary)] text-[var(--color-text-muted)]">
            <History className="h-5 w-5 opacity-60" />
          </div>
          <p className="text-xs font-bold text-[var(--color-text-primary)]">
            {isAr ? 'لا توجد نشاطات مسجلة بعد' : 'No activity recorded yet'}
          </p>
          <p className="mt-1 text-[11px] text-[var(--color-text-muted)]">
            {isAr
              ? 'عند قيامك بإنشاء محتوى أو تعديل حالته، ستظهر التحديثات هنا مباشرة.'
              : 'Updates will appear here as soon as you create or edit content.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
          {items.map((item) => {
            const config = STATUS_CONFIG[item.type] || {
              labelAr: item.type,
              labelEn: item.type,
              badge: 'bg-[var(--color-surface-secondary)] text-[var(--color-text-muted)] border-[var(--color-border)]',
              dot: 'bg-zinc-400',
            }

            const targetUrl = workspaceId ? `${baseUrl}/content/${item.id}` : '#'

            return (
              <div
                key={item.id}
                className="group flex items-center justify-between gap-3 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-3 transition-all duration-150 hover:border-[var(--color-primary)]/40 hover:bg-[var(--color-surface-secondary)]/50"
              >
                <div className="truncate">
                  <Link
                    href={targetUrl}
                    className="truncate text-xs font-bold text-[var(--color-text-primary)] group-hover:text-[var(--color-primary)] transition-colors block"
                  >
                    {item.title}
                  </Link>
                  <div className="mt-1 flex items-center gap-2 text-[11px] text-[var(--color-text-muted)]">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {formatTimestamp(item.timestamp)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${config.badge}`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${config.dot}`} />
                    <span>{isAr ? config.labelAr : config.labelEn}</span>
                  </span>

                  {workspaceId && (
                    <Link
                      href={targetUrl}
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
  )
}
