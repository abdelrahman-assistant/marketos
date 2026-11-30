'use client'

import Link from 'next/link'
import { CheckCircle2, FileText, Target, ArrowUpRight, TrendingUp } from 'lucide-react'
import type { DashboardProgressData } from '@/lib/actions/dashboard'
import { useI18n } from '@/components/I18nProvider'

interface DashboardProgressProps {
  data: DashboardProgressData
  workspaceId?: string
}

export function DashboardProgress({ data, workspaceId }: DashboardProgressProps) {
  const { lang, t } = useI18n()
  const isAr = lang === 'ar'
  const baseUrl = workspaceId ? `/workspace/${workspaceId}` : ''

  const rows = [
    {
      key: 'tasks',
      label: isAr ? t('المهام التنفيذية') : 'Task Execution',
      icon: CheckCircle2,
      progress: data.tasks,
      color: 'bg-[var(--color-primary)]',
      textColor: 'text-[var(--color-primary)]',
      href: `${baseUrl}/tasks`,
      hint: isAr ? t('المهام المنجزة مقارنة بإجمالي المهام') : 'Completed tasks out of total',
    },
    {
      key: 'content',
      label: isAr ? t('جاهزية ونشر المحتوى') : 'Content Pipeline',
      icon: FileText,
      progress: data.content,
      color: 'bg-emerald-500',
      textColor: 'text-emerald-600 dark:text-emerald-400',
      href: `${baseUrl}/content`,
      hint: isAr ? t('المحتوى الجاهز أو المنشور') : 'Ready or published content items',
    },
    {
      key: 'campaigns',
      label: isAr ? t('الحملات التسويقية') : 'Marketing Campaigns',
      icon: Target,
      progress: data.campaigns,
      color: 'bg-purple-500',
      textColor: 'text-purple-600 dark:text-purple-400',
      href: `${baseUrl}/strategy`,
      hint: isAr ? t('الحملات المرتبطة باستراتيجية العمل') : 'Campaigns aligned with strategy',
    },
  ]

  return (
    <div className="flex h-full flex-col justify-between rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-xs">
      <div>
        {/* Header */}
        <div className="mb-5 flex items-center justify-between border-b border-[var(--color-border)] pb-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--color-primary)]/10 text-[var(--color-primary)]">
              <TrendingUp className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-sm font-bold text-[var(--color-text-primary)]">
                {isAr ? t('معدل الإنجاز والإنتاجية') : 'Execution & Pipeline Progress'}
              </h3>
              <p className="text-[11px] text-[var(--color-text-muted)]">
                {isAr ? t('نظرة شمولية على معدل إتمام المهام وجاهزية المواد التسويقية') : 'Overall health and completion metrics across operations'}
              </p>
            </div>
          </div>
        </div>

        {/* Featured Metric Spotlight */}
        <div className="mb-6 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)]/60 p-4">
          <div className="flex items-baseline justify-between">
            <div>
              <span className="font-display text-4xl font-extrabold tabular-nums text-[var(--color-text-primary)]">
                {data.tasks.percentage}%
              </span>
              <p className="mt-1 text-xs font-semibold text-[var(--color-text-secondary)]">
                {isAr ? t('نسبة إنجاز المهام الإجمالية') : 'Overall Task Completion Rate'}
              </p>
            </div>
            <div className="text-end">
              <span className="text-xs font-bold tabular-nums text-[var(--color-primary)]">
                {data.tasks.completed} / {data.tasks.total}
              </span>
              <p className="text-[10px] text-[var(--color-text-muted)]">
                {isAr ? t('مهام منجزة') : 'tasks done'}
              </p>
            </div>
          </div>

          {/* Progress track */}
          <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-[var(--color-surface)] border border-[var(--color-border)]">
            <div
              className="h-full rounded-full bg-[var(--color-primary)] transition-all duration-700 ease-out"
              style={{ width: `${Math.min(100, data.tasks.percentage)}%` }}
            />
          </div>
        </div>

        {/* Granular Progress Rows */}
        <div className="space-y-4">
          {rows.map((row) => {
            const Icon = row.icon
            return (
              <div
                key={row.key}
                className="group rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-3.5 transition-colors hover:border-[var(--color-primary)]/30"
              >
                <div className="mb-2 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Icon className={`h-4 w-4 ${row.textColor}`} />
                    <span className="text-xs font-bold text-[var(--color-text-primary)]">{row.label}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-extrabold tabular-nums text-[var(--color-text-primary)]">
                      {row.progress.percentage}%
                    </span>
                    <span className="text-[11px] tabular-nums text-[var(--color-text-muted)]">
                      ({row.progress.completed}/{row.progress.total})
                    </span>
                  </div>
                </div>

                <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--color-surface-secondary)]">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${row.color}`}
                    style={{ width: `${Math.min(100, row.progress.percentage)}%` }}
                  />
                </div>

                <div className="mt-2 flex items-center justify-between text-[11px] text-[var(--color-text-muted)]">
                  <span>{row.hint}</span>
                  {workspaceId && (
                    <Link
                      href={row.href}
                      className="inline-flex items-center gap-1 font-semibold text-[var(--color-primary)] hover:underline opacity-80 group-hover:opacity-100 transition-opacity"
                    >
                      <span>{isAr ? t('عرض') : 'View'}</span>
                      <ArrowUpRight className="h-3 w-3" />
                    </Link>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
