'use client'

import Link from 'next/link'
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  FileText,
  Target,
  Users,
  ArrowUpRight,
  Clock,
  Sparkles,
} from 'lucide-react'
import type { DashboardMetricsData } from '@/lib/actions/dashboard'
import { useI18n } from '@/components/I18nProvider'

interface DashboardMetricsProps {
  data: DashboardMetricsData
  workspaceId?: string
}

export function DashboardMetrics({ data, workspaceId }: DashboardMetricsProps) {
  const { t, lang } = useI18n()
  const isAr = lang === 'ar'

  const baseUrl = workspaceId ? `/workspace/${workspaceId}` : ''

  return (
    <div className="space-y-4">
      {/* Optional Overdue Alert Banner if overdue tasks exist */}
      {data.overdue_tasks > 0 && (
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 rounded-[var(--radius-xl)] border border-[var(--color-danger)]/25 bg-[var(--color-danger)]/5 p-4 text-xs">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--color-danger)]/15 text-[var(--color-danger)]">
              <AlertTriangle className="h-5 w-5" />
            </span>
            <div>
              <p className="font-bold text-[var(--color-danger)]">
                {isAr
                  ? `تنبيه: لديك ${data.overdue_tasks} مهام متأخرة تجاوزت موعد التسليم المحدد!`
                  : `Attention: You have ${data.overdue_tasks} overdue tasks requiring immediate action!`}
              </p>
              <p className="mt-0.5 text-[11px] text-[var(--color-text-muted)]">
                {isAr
                  ? 'يُنصح بمراجعة المهام وتحديث المواعيد النهائية لضمان استمرار تدفق العمل بسلاسة.'
                  : 'Review these tasks and update due dates to maintain team workflow.'}
              </p>
            </div>
          </div>
          {workspaceId && (
            <Link
              href={`${baseUrl}/tasks`}
              className="inline-flex items-center gap-1.5 rounded-[var(--radius-md)] bg-[var(--color-danger)] px-3 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-[var(--color-danger)]/90 transition-colors shrink-0"
            >
              <span>{isAr ? 'عرض المهام المتأخرة' : 'View Overdue Tasks'}</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      )}

      {/* 4 Balanced KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* 1. Tasks Card */}
        <Link
          href={workspaceId ? `${baseUrl}/tasks` : '#'}
          className="group relative flex flex-col justify-between overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--color-primary)]/40 hover:shadow-md"
        >
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[var(--color-text-secondary)]">
                {isAr ? 'إدارة المهام' : 'Tasks & Work'}
              </span>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 group-hover:scale-110 transition-transform">
                <ClipboardList className="h-4.5 w-4.5" />
              </span>
            </div>

            <div className="mt-3 flex items-baseline gap-2">
              <span className="font-display text-3xl font-extrabold tabular-nums text-[var(--color-text-primary)]">
                {data.open_tasks}
              </span>
              <span className="text-xs text-[var(--color-text-muted)]">
                {isAr ? 'مهام مفتوحة' : 'open tasks'}
              </span>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-[var(--color-border)] pt-3 text-[11px]">
            <span className="inline-flex items-center gap-1 text-[var(--color-success)] font-medium">
              <CheckCircle2 className="h-3 w-3" />
              {data.completed_tasks} {isAr ? 'مكتملة' : 'completed'}
            </span>
            <span className="flex items-center gap-1 font-semibold text-[var(--color-primary)] group-hover:underline">
              <span>{isAr ? 'لوحة المهام' : 'View board'}</span>
              <ArrowUpRight className="h-3 w-3" />
            </span>
          </div>
        </Link>

        {/* 2. Content Pipeline Card */}
        <Link
          href={workspaceId ? `${baseUrl}/content` : '#'}
          className="group relative flex flex-col justify-between overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--color-primary)]/40 hover:shadow-md"
        >
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[var(--color-text-secondary)]">
                {isAr ? 'خط إنتاج المحتوى' : 'Content Pipeline'}
              </span>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 group-hover:scale-110 transition-transform">
                <FileText className="h-4.5 w-4.5" />
              </span>
            </div>

            <div className="mt-3 flex items-baseline gap-2">
              <span className="font-display text-3xl font-extrabold tabular-nums text-[var(--color-text-primary)]">
                {data.content_ready}
              </span>
              <span className="text-xs text-[var(--color-text-muted)]">
                {isAr ? 'جاهز للنشر' : 'ready to publish'}
              </span>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-[var(--color-border)] pt-3 text-[11px]">
            <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-medium">
              <Clock className="h-3 w-3" />
              {data.content_in_review} {isAr ? 'قيد المراجعة' : 'in review'}
            </span>
            <span className="flex items-center gap-1 font-semibold text-[var(--color-primary)] group-hover:underline">
              <span>{isAr ? 'المحتوى' : 'Content Hub'}</span>
              <ArrowUpRight className="h-3 w-3" />
            </span>
          </div>
        </Link>

        {/* 3. Campaigns & Strategy Card */}
        <Link
          href={workspaceId ? `${baseUrl}/strategy` : '#'}
          className="group relative flex flex-col justify-between overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--color-primary)]/40 hover:shadow-md"
        >
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[var(--color-text-secondary)]">
                {isAr ? 'الحملات والاستراتيجية' : 'Campaigns & Strategy'}
              </span>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 group-hover:scale-110 transition-transform">
                <Target className="h-4.5 w-4.5" />
              </span>
            </div>

            <div className="mt-3 flex items-baseline gap-2">
              <span className="font-display text-3xl font-extrabold tabular-nums text-[var(--color-text-primary)]">
                {data.campaigns}
              </span>
              <span className="text-xs text-[var(--color-text-muted)]">
                {isAr ? 'حملات نشطة' : 'active campaigns'}
              </span>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-[var(--color-border)] pt-3 text-[11px]">
            <span className="inline-flex items-center gap-1 text-[var(--color-text-muted)] font-medium">
              <Sparkles className="h-3 w-3 text-purple-500" />
              {isAr ? 'متوافقة مع الاستراتيجية' : 'Strategy aligned'}
            </span>
            <span className="flex items-center gap-1 font-semibold text-[var(--color-primary)] group-hover:underline">
              <span>{isAr ? 'الخطط' : 'Strategy'}</span>
              <ArrowUpRight className="h-3 w-3" />
            </span>
          </div>
        </Link>

        {/* 4. Team Members Card */}
        <Link
          href={workspaceId ? `${baseUrl}/members` : '#'}
          className="group relative flex flex-col justify-between overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--color-primary)]/40 hover:shadow-md"
        >
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[var(--color-text-secondary)]">
                {isAr ? 'فريق العمل' : 'Team Members'}
              </span>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 group-hover:scale-110 transition-transform">
                <Users className="h-4.5 w-4.5" />
              </span>
            </div>

            <div className="mt-3 flex items-baseline gap-2">
              <span className="font-display text-3xl font-extrabold tabular-nums text-[var(--color-text-primary)]">
                {data.members}
              </span>
              <span className="text-xs text-[var(--color-text-muted)]">
                {isAr ? 'أعضاء متعاونين' : 'collaborators'}
              </span>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-[var(--color-border)] pt-3 text-[11px]">
            <span className="inline-flex items-center gap-1 text-[var(--color-text-muted)] font-medium">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              {isAr ? 'مساحة عمل نشطة' : 'Active workspace'}
            </span>
            <span className="flex items-center gap-1 font-semibold text-[var(--color-primary)] group-hover:underline">
              <span>{isAr ? 'إدارة الفريق' : 'Manage team'}</span>
              <ArrowUpRight className="h-3 w-3" />
            </span>
          </div>
        </Link>
      </div>
    </div>
  )
}
