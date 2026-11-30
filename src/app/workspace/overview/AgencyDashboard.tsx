'use client'

import Link from 'next/link'
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  Eye,
  Users,
} from 'lucide-react'
import { useI18n } from '@/components/I18nProvider'
import { fmtDate } from '@/lib/format-localized'
import type { AgencyOverview, AgencyOverviewClient } from '@/api/handlers/workspace'

type Tone = 'neutral' | 'primary' | 'danger' | 'warning' | 'success'

const TONE: Record<Tone, string> = {
  neutral: 'bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)]',
  primary: 'bg-[var(--color-primary)]/10 text-[var(--color-primary)]',
  danger: 'bg-[var(--color-danger)]/10 text-[var(--color-danger)]',
  warning: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
  success: 'bg-[var(--color-success)]/10 text-[var(--color-success)]',
}

const CHEVRON =
  'h-4 w-4 shrink-0 text-[var(--color-text-muted)] transition-transform duration-200 group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5'

function Kpi({
  label,
  value,
  icon: Icon,
  tone = 'primary',
}: {
  label: string
  value: number
  icon: typeof Users
  tone?: Tone
}) {
  const filled = value > 0
  return (
    <div className="group bg-[var(--color-surface)] p-4 transition-colors duration-200 hover:bg-[var(--color-surface-secondary)]">
      <div className="flex min-h-[28px] items-center gap-2">
        <span
          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius-sm)] ${
            filled ? TONE[tone] : TONE.neutral
          }`}
        >
          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
        <span className="text-[11px] font-medium leading-tight text-[var(--color-text-secondary)]">{label}</span>
      </div>
      <p
        className={`mt-3 text-[26px] font-semibold leading-none tracking-tight tabular-nums ${
          filled ? 'text-[var(--color-text-primary)]' : 'text-[var(--color-text-muted)]'
        }`}
      >
        {value}
      </p>
    </div>
  )
}

function Panel({
  title,
  count,
  countTone = 'neutral',
  className = '',
  style,
  children,
}: {
  title: string
  count?: number
  countTone?: Tone
  className?: string
  style?: React.CSSProperties
  children: React.ReactNode
}) {
  return (
    <section
      className={`flex h-full w-full flex-col rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-sm)] ${className}`}
      style={style}
    >
      <div className="flex items-center justify-between gap-3 border-b border-[var(--color-border)] px-4 py-3 sm:px-5">
        <h2 className="text-sm font-semibold text-[var(--color-text-primary)]">{title}</h2>
        {typeof count === 'number' && count > 0 && (
          <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${TONE[countTone]}`}>
            {count}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-2 sm:p-2.5">{children}</div>
    </section>
  )
}

function EmptyState({
  icon: Icon,
  title,
  hint,
  tone = 'neutral',
  action,
}: {
  icon: typeof Users
  title: string
  hint: string
  tone?: Tone
  action?: { label: string; href: string }
}) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-surface-secondary)] px-4 py-8 text-center">
      <span
        className={`mb-3 flex h-10 w-10 items-center justify-center rounded-full ring-4 ring-[var(--color-surface)] ${TONE[tone]}`}
      >
        <Icon className="h-4 w-4" aria-hidden="true" />
      </span>
      <p className="text-sm font-semibold text-[var(--color-text-primary)]">{title}</p>
      <p className="mt-1 max-w-[280px] text-xs leading-relaxed text-[var(--color-text-muted)]">{hint}</p>
      {action && (
        <Link
          href={action.href}
          className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-primary)] transition-opacity hover:opacity-80"
        >
          {action.label}
          <ArrowRight className="h-3 w-3 rtl:rotate-180" aria-hidden="true" />
        </Link>
      )}
    </div>
  )
}

function ClientStat({ value, label, alert }: { value: number; label: string; alert?: boolean }) {
  return (
    <div className="min-w-0">
      <p
        className={`text-base font-semibold leading-none tabular-nums ${
          alert
            ? 'text-[var(--color-danger)]'
            : value > 0
              ? 'text-[var(--color-text-primary)]'
              : 'text-[var(--color-text-muted)]'
        }`}
      >
        {value}
      </p>
      <p className="mt-1 truncate text-[11px] text-[var(--color-text-muted)]">{label}</p>
    </div>
  )
}

function ClientCard({ client }: { client: AgencyOverviewClient }) {
  const { t } = useI18n()
  const paused = client.status === 'paused'
  const initial = client.name.charAt(0).toUpperCase() || 'W'

  return (
    <Link
      href={`/workspace/${client.id}/dashboard`}
      className="group flex h-full flex-col rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 shadow-[var(--shadow-sm)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--color-primary)]/35 hover:shadow-[var(--shadow-md)]"
    >
      <div className="flex flex-1 items-start gap-3">
        {client.logo_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={client.logo_url}
            alt=""
            className="h-11 w-11 shrink-0 rounded-[var(--radius-md)] object-cover"
          />
        ) : (
          <span
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius-md)] text-base font-bold text-white"
            style={{ backgroundColor: client.theme_color || 'var(--color-primary)' }}
          >
            {initial}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-[var(--color-text-primary)]">{client.name}</p>
          <p className="mt-1 flex items-center gap-1.5 text-[11px] text-[var(--color-text-muted)]">
            <span
              className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                paused ? 'bg-[var(--color-warning)]' : 'bg-[var(--color-success)]'
              }`}
              aria-hidden="true"
            />
            <span className="truncate">{paused ? t('Paused') : t('Active')}</span>
            {client.drafts > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="truncate">
                  {client.drafts === 1 ? t('1 draft') : t('{n} drafts', { n: client.drafts })}
                </span>
              </>
            )}
          </p>
        </div>
        <ChevronRight className={`mt-1 ${CHEVRON}`} aria-hidden="true" />
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2 border-t border-[var(--color-border)] pt-3">
        <ClientStat value={client.open_tasks} label={t('Open')} alert={client.overdue_tasks > 0} />
        <ClientStat value={client.scheduled_week} label={t('Scheduled')} />
        <ClientStat value={client.published_week} label={t('Published')} />
      </div>
    </Link>
  )
}

export function AgencyDashboard({ data }: { data: AgencyOverview }) {
  const { t, dir } = useI18n()
  const { totals } = data

  return (
    <div dir={dir} className="space-y-6">
      <section className="mos-rise">
        <h1 className="text-2xl font-bold tracking-tight text-[var(--color-text-primary)]">{t('Agency dashboard')}</h1>
        <p className="mt-1.5 text-sm text-[var(--color-text-muted)]">
          {t('Everything across all your clients, in one place.')}
        </p>
      </section>

      <section
        className="mos-rise grid grid-cols-2 gap-px overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-border)] shadow-[var(--shadow-sm)] sm:grid-cols-3 lg:grid-cols-6"
        style={{ animationDelay: '60ms' }}
      >
        <Kpi label={t('Clients')} value={totals.clients} icon={Users} />
        <Kpi label={t('Open tasks')} value={totals.open_tasks} icon={ClipboardList} />
        <Kpi label={t('Overdue tasks')} value={totals.overdue_tasks} icon={AlertTriangle} tone="danger" />
        <Kpi label={t('Awaiting review')} value={totals.in_review} icon={Eye} tone="warning" />
        <Kpi label={t('Scheduled this week')} value={totals.scheduled_week} icon={CalendarClock} />
        <Kpi label={t('Published this week')} value={totals.published_week} icon={CheckCircle2} tone="success" />
      </section>

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Panel
          title={t('Needs attention')}
          count={data.attention.length}
          countTone={data.attention.some((a) => a.kind === 'overdue_task') ? 'danger' : 'warning'}
          className="mos-rise"
          style={{ animationDelay: '120ms' }}
        >
          {data.attention.length === 0 ? (
            <EmptyState
              icon={CheckCircle2}
              tone="success"
              title={t('All clear')}
              hint={t('No overdue tasks or posts waiting for review.')}
            />
          ) : (
            <ul className="flex flex-col">
              {data.attention.map((a) => {
                const overdue = a.kind === 'overdue_task'
                return (
                  <li key={`${a.kind}-${a.id}`}>
                    <Link
                      href={
                        overdue
                          ? `/workspace/${a.workspace_id}/tasks`
                          : `/workspace/${a.workspace_id}/content/${a.id}`
                      }
                      className="group flex items-center gap-3 rounded-[var(--radius-md)] px-2.5 py-2.5 transition-colors duration-150 hover:bg-[var(--color-surface-secondary)]"
                    >
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-sm)] ${
                          overdue ? TONE.danger : TONE.warning
                        }`}
                      >
                        {overdue ? (
                          <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Eye className="h-4 w-4" aria-hidden="true" />
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-[var(--color-text-primary)]">
                          {a.title}
                        </span>
                        <span className="mt-0.5 block truncate text-xs text-[var(--color-text-muted)]">
                          {a.workspace_name} ·{' '}
                          {overdue ? t('Overdue since') : t('Waiting for review since')}{' '}
                          {a.at ? fmtDate(a.at, { month: 'short', day: 'numeric' }) : '—'}
                        </span>
                      </span>
                      <ChevronRight className={CHEVRON} aria-hidden="true" />
                    </Link>
                  </li>
                )
              })}
            </ul>
          )}
        </Panel>

        <Panel
          title={t('Coming up')}
          count={data.upcoming.length}
          countTone="primary"
          className="mos-rise"
          style={{ animationDelay: '180ms' }}
        >
          {data.upcoming.length === 0 ? (
            <EmptyState
              icon={CalendarClock}
              tone="primary"
              title={t('Nothing scheduled')}
              hint={t('Scheduled posts will appear here.')}
              action={{ label: t('Schedule a post'), href: '/workspace' }}
            />
          ) : (
            <ul className="flex flex-col">
              {data.upcoming.map((u) => (
                <li key={u.id}>
                  <Link
                    href={`/workspace/${u.workspace_id}/content/${u.id}`}
                    className="group flex items-center gap-3 rounded-[var(--radius-md)] px-2.5 py-2.5 transition-colors duration-150 hover:bg-[var(--color-surface-secondary)]"
                  >
                    <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-sm)] ${TONE.primary}`}>
                      <CalendarClock className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-[var(--color-text-primary)]">
                        {u.title}
                      </span>
                      <span className="mt-0.5 block truncate text-xs text-[var(--color-text-muted)]">
                        {u.workspace_name} · {fmtDate(u.at, { month: 'short', day: 'numeric' })}
                      </span>
                    </span>
                    <ChevronRight className={CHEVRON} aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </section>

      <section className="mos-rise" style={{ animationDelay: '240ms' }}>
        <div className="mb-3 flex items-center justify-between gap-3">
          <div className="flex items-baseline gap-2">
            <h2 className="text-sm font-semibold text-[var(--color-text-primary)]">{t('Clients')}</h2>
            <span className="text-xs tabular-nums text-[var(--color-text-muted)]">{data.clients.length}</span>
          </div>
          <Link
            href="/workspace"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-primary)] transition-opacity hover:opacity-80"
          >
            {t('All workspaces')}
            <ArrowRight className="h-3 w-3 rtl:rotate-180" aria-hidden="true" />
          </Link>
        </div>

        {data.clients.length === 0 ? (
          <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-2 shadow-[var(--shadow-sm)]">
            <EmptyState
              icon={Users}
              tone="primary"
              title={t('No clients yet')}
              hint={t('Create a workspace for your first client.')}
              action={{ label: t('All workspaces'), href: '/workspace' }}
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {data.clients.map((c) => (
              <ClientCard key={c.id} client={c} />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
