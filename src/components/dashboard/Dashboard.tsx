'use client'

import { AskAi } from './AskAi'
import { OnboardingGuide } from '@/components/onboarding/OnboardingGuide'
import Link from 'next/link'
import { BarChart3, Calendar, PenTool, Settings } from 'lucide-react'
import { HomeBoard } from './HomeBoard'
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
  useEffect(() => {
    // Deferred to a callback so state is not set synchronously in the effect.
    const id = requestAnimationFrame(() => setNow(new Date()))
    return () => cancelAnimationFrame(id)
  }, [])

  const todayFormatted = now
    ? now.toLocaleDateString(isAr ? 'ar-EG-u-nu-latn' : 'en-US', {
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
    <div className="w-full space-y-5 p-4 md:p-6 lg:p-8">
      <OnboardingGuide />
      {/* ────────── Header: Greeting + Workspace name + Status ────────── */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          {data.workspaceLogoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={data.workspaceLogoUrl} alt={data.workspaceName || ''} className="h-14 w-14 shrink-0 rounded-2xl object-cover shadow-md" />
          ) : (
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-2xl font-bold text-white shadow-md" style={{ background: data.workspaceColor || 'var(--color-primary)' }}>{(data.workspaceName || 'W').charAt(0).toUpperCase()}</span>
          )}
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

      {workspaceId && <HomeBoard data={data} workspaceId={workspaceId} />}

      {workspaceId && <AskAi workspaceId={workspaceId} />}

      {/* ────────── Two Columns: 60% Left (Activity) / 40% Right (Upcoming + Quick Actions) ────────── */}
      <div className="grid w-full grid-cols-1 items-start gap-5 lg:grid-cols-12">
        {/* Left Column (60%): Activity feed / recent items */}
        <div className="flex flex-col gap-5 lg:col-span-7 xl:col-span-8">
          <DashboardActivity items={data.activity} workspaceId={workspaceId} />
        </div>

        {/* Right Column (40%): Quick actions + Upcoming deadlines */}
        <div className="space-y-5 lg:col-span-5 xl:col-span-4">
          <div>
            <h2 className="mb-3 flex items-center gap-2 text-base font-semibold text-[var(--color-text-primary)]">
              {t('Quick Actions')}
            </h2>
            <div className="grid grid-cols-2 gap-3" data-qa="home-quick">
              {([
                [`${baseUrl}/content/new`, PenTool, t('New Content'), t('Create a post'), '59,130,246'],
                [`${baseUrl}/calendar`, Calendar, t('Calendar'), t('Schedule posts'), '168,85,247'],
                [`${baseUrl}/analytics`, BarChart3, t('View analytics'), t('Track performance'), '16,185,129'],
                [`${baseUrl}/settings`, Settings, t('Workspace Settings'), t('Manage workspace'), '245,158,11'],
              ] as const).map(([href, Icon, title, sub, c]) => (
                <Link key={href} href={href} className="group flex items-center gap-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 transition-all hover:-translate-y-0.5 hover:shadow-md">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white" style={{ background: `rgb(${c})` }}><Icon className="h-5 w-5" /></span>
                  <span className="min-w-0 text-start">
                    <span className="block truncate text-sm font-semibold text-[var(--color-text-primary)]">{title}</span>
                    <span className="block truncate text-xs text-[var(--color-text-muted)]">{sub}</span>
                  </span>
                </Link>
              ))}
            </div>
          </div>

          {/* Upcoming Deadlines */}
          <DashboardUpcoming items={data.upcoming} workspaceId={workspaceId} />
        </div>
      </div>
    </div>
  )
}
