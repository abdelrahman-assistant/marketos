'use client'

import Link from 'next/link'
import { AlertTriangle, CalendarClock, CheckCircle2, ChevronRight, ClipboardList, Eye, Users } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { useI18n } from '@/components/I18nProvider'
import { fmtDate } from '@/lib/format-localized'
import type { AgencyOverview } from '@/api/handlers/workspace'

function Kpi({
  label,
  value,
  icon: Icon,
  tone = 'default',
}: {
  label: string
  value: number
  icon: typeof Users
  tone?: 'default' | 'danger' | 'warning' | 'success'
}) {
  const toneClass =
    tone === 'danger'
      ? 'bg-[var(--color-danger)]/10 text-[var(--color-danger)]'
      : tone === 'warning'
        ? 'bg-[var(--color-warning)]/10 text-[var(--color-warning)]'
        : tone === 'success'
          ? 'bg-[var(--color-success)]/10 text-[var(--color-success)]'
          : 'bg-[var(--color-primary)]/10 text-[var(--color-primary)]'
  return (
    <Card className="!p-4">
      <div className="flex items-center gap-3">
        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] ${toneClass}`}>
          <Icon className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <p className="text-2xl font-bold tabular-nums leading-none text-[var(--color-text-primary)]">{value}</p>
          <p className="mt-1.5 text-xs leading-snug text-[var(--color-text-muted)]">{label}</p>
        </div>
      </div>
    </Card>
  )
}

function Chip({ children, tone }: { children: React.ReactNode; tone?: 'danger' | 'warning' | 'muted' }) {
  const cls =
    tone === 'danger'
      ? 'bg-[var(--color-danger)]/10 text-[var(--color-danger)]'
      : tone === 'warning'
        ? 'bg-[var(--color-warning)]/10 text-[var(--color-warning)]'
        : 'bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)]'
  return <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium tabular-nums ${cls}`}>{children}</span>
}

export function AgencyDashboard({ data }: { data: AgencyOverview }) {
  const { t, dir } = useI18n()
  const { totals } = data
  const Arrow = ChevronRight

  return (
    <div dir={dir} className="space-y-6">
      <section>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--color-text-primary)]">{t('Agency dashboard')}</h1>
        <p className="mt-1.5 text-sm text-[var(--color-text-muted)]">
          {t('Everything across all your clients, in one place.')}
        </p>
      </section>

      <section className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        <Kpi label={t('Clients')} value={totals.clients} icon={Users} />
        <Kpi label={t('Open tasks')} value={totals.open_tasks} icon={ClipboardList} />
        <Kpi label={t('Overdue tasks')} value={totals.overdue_tasks} icon={AlertTriangle} tone={totals.overdue_tasks > 0 ? 'danger' : 'default'} />
        <Kpi label={t('Awaiting review')} value={totals.in_review} icon={Eye} tone={totals.in_review > 0 ? 'warning' : 'default'} />
        <Kpi label={t('Scheduled this week')} value={totals.scheduled_week} icon={CalendarClock} />
        <Kpi label={t('Published this week')} value={totals.published_week} icon={CheckCircle2} tone="success" />
      </section>

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="mb-3 text-sm font-semibold text-[var(--color-text-primary)]">{t('Needs attention')}</h2>
          {data.attention.length === 0 ? (
            <p className="py-6 text-center text-sm text-[var(--color-text-muted)]">{t('Nothing needs attention right now.')}</p>
          ) : (
            <ul className="divide-y divide-[var(--color-border)]">
              {data.attention.map((a) => (
                <li key={`${a.kind}-${a.id}`}>
                  <Link
                    href={a.kind === 'in_review' ? `/workspace/${a.workspace_id}/content/${a.id}` : `/workspace/${a.workspace_id}/tasks`}
                    className="flex items-center gap-3 py-3 transition-colors hover:bg-[var(--color-surface-secondary)] -mx-2 px-2 rounded-[var(--radius-sm)]"
                  >
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                        a.kind === 'overdue_task'
                          ? 'bg-[var(--color-danger)]/10 text-[var(--color-danger)]'
                          : 'bg-[var(--color-warning)]/10 text-[var(--color-warning)]'
                      }`}
                    >
                      {a.kind === 'overdue_task' ? <AlertTriangle className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-[var(--color-text-primary)]">{a.title}</span>
                      <span className="block truncate text-xs text-[var(--color-text-muted)]">
                        {a.workspace_name} · {a.kind === 'overdue_task' ? t('Overdue since') : t('Waiting for review since')}{' '}
                        {a.at ? fmtDate(a.at, { month: 'short', day: 'numeric' }) : '—'}
                      </span>
                    </span>
                    <Arrow className="h-4 w-4 shrink-0 text-[var(--color-text-muted)] rtl:rotate-180" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <h2 className="mb-3 text-sm font-semibold text-[var(--color-text-primary)]">{t('Coming up')}</h2>
          {data.upcoming.length === 0 ? (
            <p className="py-6 text-center text-sm text-[var(--color-text-muted)]">{t('No scheduled posts yet.')}</p>
          ) : (
            <ul className="divide-y divide-[var(--color-border)]">
              {data.upcoming.map((u) => (
                <li key={u.id}>
                  <Link
                    href={`/workspace/${u.workspace_id}/content/${u.id}`}
                    className="flex items-center gap-3 py-3 transition-colors hover:bg-[var(--color-surface-secondary)] -mx-2 px-2 rounded-[var(--radius-sm)]"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary)]/10 text-[var(--color-primary)]">
                      <CalendarClock className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-[var(--color-text-primary)]">{u.title}</span>
                      <span className="block truncate text-xs text-[var(--color-text-muted)]">
                        {u.workspace_name} · {fmtDate(u.at, { month: 'short', day: 'numeric' })}
                      </span>
                    </span>
                    <Arrow className="h-4 w-4 shrink-0 text-[var(--color-text-muted)] rtl:rotate-180" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[var(--color-text-primary)]">{t('Clients')}</h2>
          <Link href="/workspace" className="text-xs font-medium text-[var(--color-primary)] hover:underline">
            {t('All workspaces')}
          </Link>
        </div>
        {data.clients.length === 0 ? (
          <Card>
            <p className="py-6 text-center text-sm text-[var(--color-text-muted)]">{t('No clients yet. Create a workspace for your first client.')}</p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {data.clients.map((c) => (
              <Link key={c.id} href={`/workspace/${c.id}/dashboard`} className="block">
                <Card className="h-full !p-4">
                  <div className="flex items-center gap-3">
                    <span
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] text-sm font-bold text-white"
                      style={{ background: c.theme_color || 'var(--color-primary)' }}
                    >
                      {c.name.charAt(0).toUpperCase()}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-[var(--color-text-primary)]">{c.name}</p>
                      {c.status === 'paused' && <p className="text-xs text-[var(--color-warning)]">{t('Paused')}</p>}
                    </div>
                    <Arrow className="h-4 w-4 shrink-0 text-[var(--color-text-muted)] rtl:rotate-180" />
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    <Chip tone={c.overdue_tasks > 0 ? 'danger' : 'muted'}>
                      {t('{n} open tasks', { n: c.open_tasks })}
                      {c.overdue_tasks > 0 ? ` · ${t('{n} overdue', { n: c.overdue_tasks })}` : ''}
                    </Chip>
                    {c.in_review > 0 && <Chip tone="warning">{t('{n} in review', { n: c.in_review })}</Chip>}
                    <Chip>{t('{n} scheduled', { n: c.scheduled_week })}</Chip>
                    <Chip>{t('{n} published', { n: c.published_week })}</Chip>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
