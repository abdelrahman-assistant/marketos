'use client'

import { AskAi } from './AskAi'
import { OnboardingGuide } from '@/components/onboarding/OnboardingGuide'
import Link from 'next/link'
import { Plus, Calendar, PenTool } from 'lucide-react'
import { DashboardMetrics } from './DashboardMetrics'
import { DashboardUpcoming } from './DashboardUpcoming'
import { DashboardActivity } from './DashboardActivity'
import type { DashboardData } from '@/lib/actions/dashboard'
import { useEffect, useState } from 'react'
import { useI18n } from '@/components/I18nProvider'

interface DashboardProps {
  data: DashboardData
  workspaceId?: string
}

export function Dashboard({ data, workspaceId }: DashboardProps) {
  const { t, lang } = useI18n()
  const isAr = lang === 'ar'
  const baseUrl = workspaceId ? `/workspace/${workspaceId}` : ''

  // Time-based greeting and date are computed after mount: rendering them on
  // the server (UTC) and hydrating on the client (local time) caused React
  // hydration error #418.
  const [now, setNow] = useState<Date | null>(null)
  useEffect(() => setNow(new Date()), [])

  const todayFormatted = now
    ? now.toLocaleDateString(isAr ? 'ar-EG' : 'en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : ''

  const hour = now?.getHours() ?? 12
  const greeting = !now
    ? ''
    : isAr
      ? hour < 12 ? t('صباح الخير') : hour < 18 ? t('مساء الخير') : t('مساء الخير')
      : hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5 p-4 md:p-6 lg:p-8">
      <OnboardingGuide />
      {/* ────────── Header: Greeting + Workspace name + Status ────────── */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--color-text-primary)]">
            {data.workspaceName || t('Workspace Dashboard')}
          </h1>
          <p className="mt-1.5 text-sm text-[var(--color-text-muted)]">
            {greeting}
            {isAr ? '، ' : ', '}
            {todayFormatted}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {data.workspaceStatus === 'suspended' ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-danger)]/10 px-2.5 py-1 text-xs font-medium text-[var(--color-danger)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-danger)]" aria-hidden="true" />
              {t('Suspended by platform')}
            </span>
          ) : data.workspaceStatus === 'archived' ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-text-muted)]/10 px-2.5 py-1 text-xs font-medium text-[var(--color-text-muted)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-text-muted)]" aria-hidden="true" />
              {t('Archived')}
            </span>
          ) : data.workspaceStatus === 'paused' ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-warning)]/10 px-2.5 py-1 text-xs font-medium text-[var(--color-warning)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-warning)]" aria-hidden="true" />
              {t('Paused')}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-success)]/10 px-2.5 py-1 text-xs font-medium text-[var(--color-success)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-success)]" aria-hidden="true" />
              {t('Active')}
            </span>
          )}
        </div>
      </div>

      {/* ────────── 4 KPI Cards in a row (full width) ────────── */}
      <DashboardMetrics data={data.metrics} workspaceId={workspaceId} />

      {workspaceId && <AskAi workspaceId={workspaceId} />}

      {/* ────────── Two Columns: 60% Left (Activity) / 40% Right (Upcoming + Quick Actions) ────────── */}
      <div className="grid w-full grid-cols-1 items-start gap-5 lg:grid-cols-12">
        {/* Left Column (60%): Activity feed / recent items */}
        <div className="flex flex-col gap-5 lg:col-span-7 xl:col-span-8">
          <DashboardActivity items={data.activity} workspaceId={workspaceId} />
        </div>

        {/* Right Column (40%): Quick actions + Upcoming deadlines */}
        <div className="space-y-5 lg:col-span-5 xl:col-span-4">
          {/* Quick actions - Bento style grid */}
          <div>
            <h2 className="mb-3 text-sm font-semibold text-[var(--color-text-primary)]">
              {t('Quick Actions')}
            </h2>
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
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--color-primary)]/10 text-[var(--color-primary)] group-hover:bg-[var(--color-primary)] group-hover:text-white transition-colors">
                  <Plus className="h-4 w-4" />
                </div>
                <span className="text-xs font-semibold text-[var(--color-text-primary)]">{t('Add Task')}</span>
              </Link>

              <Link
                href={`${baseUrl}/calendar`}
                className="col-span-2 group flex flex-row items-center gap-3 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 shadow-xs transition-all hover:border-[var(--color-primary)]/50 hover:shadow-[var(--shadow-md)]"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--color-primary)]/10 text-[var(--color-primary)] group-hover:bg-[var(--color-primary)] group-hover:text-white transition-colors shrink-0">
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
