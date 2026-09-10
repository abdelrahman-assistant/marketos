'use client'

import Link from 'next/link'
import { Plus, Calendar } from 'lucide-react'
import { DashboardMetrics } from './DashboardMetrics'
import { DashboardUpcoming } from './DashboardUpcoming'
import { DashboardActivity } from './DashboardActivity'
import type { DashboardData } from '@/lib/actions/dashboard'
import { useI18n } from '@/components/I18nProvider'

interface DashboardProps {
  data: DashboardData
  workspaceId?: string
}

export function Dashboard({ data, workspaceId }: DashboardProps) {
  const { t, lang } = useI18n()
  const isAr = lang === 'ar'
  const baseUrl = workspaceId ? `/workspace/${workspaceId}` : ''

  const todayFormatted = new Date().toLocaleDateString(isAr ? 'ar-SA' : 'en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })

  return (
    <div className="w-full space-y-6 p-4 md:p-6 lg:p-8">
      {/* ────────── Header: Workspace name + date + status badge ────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-1">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--color-text-primary)]">
            {data.workspaceName || t('Workspace Dashboard')}
          </h1>
          <p className="mt-0.5 text-xs text-[var(--color-text-muted)]">
            {todayFormatted}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            <span>{t('Active')}</span>
          </span>
        </div>
      </div>

      {/* ────────── 4 KPI Cards in a row (full width) ────────── */}
      <DashboardMetrics data={data.metrics} workspaceId={workspaceId} />

      {/* ────────── Two Columns: 60% Left (Activity) / 40% Right (Upcoming + Quick Actions) ────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 w-full items-start">
        {/* Left Column (60%): Activity feed / recent items */}
        <div className="lg:col-span-7 xl:col-span-7">
          <DashboardActivity items={data.activity} workspaceId={workspaceId} />
        </div>

        {/* Right Column (40%): Quick actions + Upcoming deadlines */}
        <div className="lg:col-span-5 xl:col-span-5 space-y-5">
          {/* Quick actions (small ghost buttons) */}
          <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-xs">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)] block mb-3">
              {t('Quick Actions')}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={`${baseUrl}/content/new`}
                className="inline-flex h-8 items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-xs font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text-primary)] transition-colors"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{t('New Content')}</span>
              </Link>
              <Link
                href={`${baseUrl}/tasks`}
                className="inline-flex h-8 items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-xs font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text-primary)] transition-colors"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{t('Add Task')}</span>
              </Link>
              <Link
                href={`${baseUrl}/calendar`}
                className="inline-flex h-8 items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-xs font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text-primary)] transition-colors"
              >
                <Calendar className="h-3.5 w-3.5" />
                <span>{t('Calendar')}</span>
              </Link>
            </div>
          </div>

          {/* Upcoming Deadlines */}
          <DashboardUpcoming items={data.upcoming} workspaceId={workspaceId} />
        </div>
      </div>
    </div>
  )
}
