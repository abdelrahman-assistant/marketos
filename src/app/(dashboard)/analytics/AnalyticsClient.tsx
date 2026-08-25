'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { BarChart3, Clock, Timer, RefreshCw } from 'lucide-react'
import { getPublishingAnalytics } from '@/lib/actions/analytics'
import type { PublishingAnalytics } from '@/lib/actions/analytics'
import { useI18n } from '@/components/I18nProvider'


function StatCard({
  icon,
  label,
  value,
  accent,
}: {
  icon: React.ReactNode
  label: string
  value: string
  accent: string
}) {
  return (
    <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
      <div className="flex items-center gap-2 text-[var(--color-text-secondary)]">
        <span className={accent}>{icon}</span>
        <span className="text-xs font-medium uppercase tracking-wide">{label}</span>
      </div>
      <p className="mt-2 text-2xl font-bold">{value}</p>
    </div>
  )
}

export function AnalyticsClient({
  workspaceId,
  analytics: initialAnalytics,
}: {
  workspaceId: string | null
  analytics: PublishingAnalytics | null
}) {
  const { t } = useI18n()
  const router = useRouter()
  const [analytics, setAnalytics] = useState(initialAnalytics)
  const [refreshing, setRefreshing] = useState(false)

  const handleRefresh = async () => {
    if (!workspaceId) return
    setRefreshing(true)
    try {
      const next = await getPublishingAnalytics(workspaceId)
      setAnalytics(next)
      router.refresh()
    } finally {
      setRefreshing(false)
    }
  }

  if (!analytics) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">{t('Publishing Analytics')}</h1>
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--color-border)] py-16 text-center">
          <BarChart3 className="mb-3 h-10 w-10 text-[var(--color-text-secondary)]" />
          <p className="text-sm font-medium text-[var(--color-text-secondary)]">
            {t('No metrics available yet.')}
          </p>
        </div>
      </div>
    )
  }

  const maxDaily = Math.max(...analytics.dailySeries.map((d) => d.published), 1)
  const maxPlatform = Math.max(
    ...analytics.byPlatform.map((p) => p.published + p.failed),
    1,
  )

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t('Publishing Analytics')}</h1>
        <button
          onClick={handleRefresh}
          disabled={refreshing || !workspaceId}
          className="inline-flex items-center gap-1.5 rounded-[var(--radius-md)] bg-[var(--color-primary)] px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
          {t('Refresh')}
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          icon={<BarChart3 className="h-4 w-4" />}
          label={t('Published')}
          value={String(analytics.totals.published)}
          accent="text-emerald-500"
        />
        <StatCard
          icon={<Clock className="h-4 w-4" />}
          label={t('Success rate')}
          value={`${analytics.successRate}%`}
          accent="text-[var(--color-primary)]"
        />
        <StatCard
          icon={<Timer className="h-4 w-4" />}
          label={t('Avg. time to publish')}
          value={analytics.avgTimeToPublishMin !== null ? `${analytics.avgTimeToPublishMin}m` : '—'}
          accent="text-sky-500"
        />
        <StatCard
          icon={<RefreshCw className="h-4 w-4" />}
          label={t('In progress')}
          value={String(analytics.totals.inProgress)}
          accent="text-amber-500"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5">
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-[var(--color-text-secondary)]">
            {t('Last 14 days')}
          </h2>
          <div className="flex h-48 items-end gap-1.5">
            {analytics.dailySeries.map((day) => (
              <div key={day.date} className="flex flex-1 flex-col items-center gap-1" title={`${day.date}: ${day.published}`}>
                <div className="flex w-full flex-1 items-end">
                  <div
                    className="w-full rounded-t bg-[var(--color-primary)]/80 transition-all"
                    style={{ height: `${Math.max((day.published / maxDaily) * 100, day.published > 0 ? 6 : 2)}px` }}
                  />
                </div>
                <span className="text-[10px] text-[var(--color-text-secondary)]">
                  {new Date(day.date + 'T00:00:00').getMonth() + 1}/{new Date(day.date + 'T00:00:00').getDate()}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5">
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-[var(--color-text-secondary)]">
            {t('By platform')}
          </h2>
          {analytics.byPlatform.length === 0 ? (
            <p className="text-sm text-[var(--color-text-secondary)]">{t('No publishing activity yet.')}</p>
          ) : (
            <ul className="space-y-3">
              {analytics.byPlatform.map((p) => {
                const total = p.published + p.failed
                return (
                  <li key={p.platform}>
                    <div className="mb-1 flex items-center justify-between text-sm">
                      <span className="font-medium capitalize">{p.platform}</span>
                      <span className="text-xs text-[var(--color-text-secondary)]">
                        {p.published} {t('published ·')} {p.failed} {t('failed')}
                      </span>
                    </div>
                    <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[var(--color-surface-secondary)]">
                      <div
                        className="bg-emerald-500"
                        style={{ width: `${total > 0 ? (p.published / maxPlatform) * 100 : 0}%` }}
                      />
                      <div
                        className="bg-red-500"
                        style={{ width: `${total > 0 ? (p.failed / maxPlatform) * 100 : 0}%` }}
                      />
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      </div>

      <section className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5">
        <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-[var(--color-text-secondary)]">
          {t('Recent failures')}
        </h2>
        {analytics.recentFailures.length === 0 ? (
          <p className="text-sm text-[var(--color-text-secondary)]">{t('No recent failures.')}</p>
        ) : (
          <ul className="space-y-2">
            {analytics.recentFailures.map((f) => (
              <li key={f.id} className="rounded-lg border border-red-500/20 bg-red-500/5 p-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{f.title}</p>
                    <p className="truncate text-xs text-[var(--color-text-secondary)]">{f.error}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <span className="text-[10px] font-bold uppercase tracking-wide text-red-500">{t('Failed')}</span>
                    <p className="text-xs text-[var(--color-text-secondary)]">{f.platform}</p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}