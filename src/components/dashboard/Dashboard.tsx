'use client'

import { AskAi } from './AskAi'
import Link from 'next/link'
import { Plus, Calendar, PenTool, LayoutDashboard } from 'lucide-react'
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

  const todayFormatted = new Date().toLocaleDateString(isAr ? 'ar-EG' : 'en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })

  // Simple time-based greeting
  const hour = new Date().getHours()
  const greeting = isAr
    ? hour < 12 ? t('صباح الخير') : hour < 18 ? t('مساء الخير') : t('مساء الخير')
    : hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'

  return (
    <div className="w-full space-y-8 p-4 md:p-6 lg:p-8 max-w-7xl mx-auto">
      {/* ────────── Header: Greeting + Workspace name + Status ────────── */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-2 border-b border-[var(--color-border)]/40">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--color-text-primary)] mb-1 flex items-center gap-2">
            <LayoutDashboard className="w-6 h-6 text-[var(--color-primary)] opacity-80" />
            {data.workspaceName || t('Workspace Dashboard')}
          </h1>
          <p className="text-sm text-[var(--color-text-secondary)] flex items-center gap-1.5">
            <span className="font-medium text-[var(--color-text-primary)]">{greeting}{isAr ? '،' : ','}</span> 
            <span>{todayFormatted}</span>
          </p>
        </div>

        <div className="flex items-center gap-2 pb-1">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 shadow-xs">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <span>{t('Active')}</span>
          </div>
        </div>
      </div>

      {/* ────────── 4 KPI Cards in a row (full width) ────────── */}
      <DashboardMetrics data={data.metrics} workspaceId={workspaceId} />

      {workspaceId && <AskAi workspaceId={workspaceId} />}

      {/* ────────── Two Columns: 60% Left (Activity) / 40% Right (Upcoming + Quick Actions) ────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 w-full items-start">
        {/* Left Column (60%): Activity feed / recent items */}
        <div className="lg:col-span-7 xl:col-span-8 flex flex-col gap-8">
          <DashboardActivity items={data.activity} workspaceId={workspaceId} />
        </div>

        {/* Right Column (40%): Quick actions + Upcoming deadlines */}
        <div className="lg:col-span-5 xl:col-span-4 space-y-8">
          {/* Quick actions - Bento style grid */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-[var(--color-text-muted)] mb-3">
              {t('Quick Actions')}
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <Link
                href={`${baseUrl}/content/new`}
                className="group flex flex-col items-start gap-3 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 shadow-xs transition-all hover:border-[var(--color-primary)]/50 hover:shadow-[var(--shadow-md)]"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--color-primary)]/10 text-[var(--color-primary)] group-hover:bg-[var(--color-primary)] group-hover:text-white transition-colors">
                  <PenTool className="h-4 w-4" />
                </div>
                <span className="text-xs font-semibold text-[var(--color-text-primary)]">{t('New Content')}</span>
              </Link>
              
              <Link
                href={`${baseUrl}/tasks`}
                className="group flex flex-col items-start gap-3 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 shadow-xs transition-all hover:border-[var(--color-primary)]/50 hover:shadow-[var(--shadow-md)]"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-500/10 text-indigo-500 group-hover:bg-indigo-500 group-hover:text-white transition-colors">
                  <Plus className="h-4 w-4" />
                </div>
                <span className="text-xs font-semibold text-[var(--color-text-primary)]">{t('Add Task')}</span>
              </Link>

              <Link
                href={`${baseUrl}/calendar`}
                className="col-span-2 group flex flex-row items-center gap-3 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 shadow-xs transition-all hover:border-[var(--color-primary)]/50 hover:shadow-[var(--shadow-md)]"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-500/10 text-amber-500 group-hover:bg-amber-500 group-hover:text-white transition-colors shrink-0">
                  <Calendar className="h-4 w-4" />
                </div>
                <div className="flex flex-col text-start">
                  <span className="text-xs font-semibold text-[var(--color-text-primary)]">{t('Calendar')}</span>
                  <span className="text-[10px] text-[var(--color-text-muted)] mt-0.5">{t('خطط وشوف كل المحتوى في مكان واحد')}</span>
                </div>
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
