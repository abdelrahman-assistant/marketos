'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { AlertTriangle, ChevronRight, ClipboardList } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { useI18n } from '@/components/I18nProvider'
import { fmtDate } from '@/lib/format-localized'
import type { AgencyTask } from '@/api/handlers/workspace'

const STATUS_LABEL: Record<string, string> = {
  todo: 'To do',
  in_progress: 'In progress',
  review: 'In review',
  blocked: 'Blocked',
}

const STATUS_DOT: Record<string, string> = {
  todo: 'bg-[var(--color-text-muted)]',
  in_progress: 'bg-[var(--color-primary)]',
  review: 'bg-[var(--color-warning)]',
  blocked: 'bg-[var(--color-danger)]',
}

export function AgencyTasks({ tasks, clients }: { tasks: AgencyTask[]; clients: { id: string; name: string }[] }) {
  const { t, dir } = useI18n()
  const [client, setClient] = useState('all')
  const [onlyOverdue, setOnlyOverdue] = useState(false)

  const visible = useMemo(
    () => tasks.filter((x) => (client === 'all' || x.workspace_id === client) && (!onlyOverdue || x.overdue)),
    [tasks, client, onlyOverdue],
  )
  const overdueCount = tasks.filter((x) => x.overdue).length
  const filtered = client !== 'all' || onlyOverdue

  return (
    <div dir={dir} className="space-y-5">
      <section className="mos-rise flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--color-text-primary)]">{t('All tasks')}</h1>
          <p className="mt-1.5 text-sm text-[var(--color-text-muted)]">{t('Open tasks across all your clients.')}</p>
        </div>
        <p className="text-xs tabular-nums text-[var(--color-text-muted)]">
          {t('{n} open tasks', { n: visible.length })}
        </p>
      </section>

      <div className="mos-rise flex flex-wrap items-center gap-2" style={{ animationDelay: '60ms' }}>
        <select
          value={client}
          onChange={(e) => setClient(e.target.value)}
          aria-label={t('Filter by client')}
          className="h-9 cursor-pointer rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-sm text-[var(--color-text-primary)] outline-none transition-colors focus:border-[var(--color-primary)]"
        >
          <option value="all">{t('All clients')}</option>
          {clients.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => setOnlyOverdue((v) => !v)}
          aria-pressed={onlyOverdue}
          className={`flex h-9 cursor-pointer items-center gap-1.5 rounded-[var(--radius-md)] border px-3 text-sm font-medium transition-colors ${
            onlyOverdue
              ? 'border-[var(--color-danger)]/40 bg-[var(--color-danger)]/10 text-[var(--color-danger)]'
              : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)]'
          }`}
        >
          <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
          {t('Overdue only')}
          <span className="tabular-nums opacity-70">{overdueCount}</span>
        </button>
      </div>

      {visible.length === 0 ? (
        <Card>
          <div className="flex flex-col items-center py-10 text-center">
            <span className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-[var(--color-surface-secondary)] text-[var(--color-text-muted)]">
              <ClipboardList className="h-4 w-4" aria-hidden="true" />
            </span>
            <p className="text-sm font-semibold text-[var(--color-text-primary)]">{t('No open tasks.')}</p>
            <p className="mt-1 max-w-[280px] text-xs leading-relaxed text-[var(--color-text-muted)]">
              {filtered ? t('Try changing your search or filters.') : t('Tasks assigned across your clients will appear here.')}
            </p>
            {filtered && (
              <button
                type="button"
                onClick={() => {
                  setClient('all')
                  setOnlyOverdue(false)
                }}
                className="mt-3 cursor-pointer text-xs font-semibold text-[var(--color-primary)] transition-opacity hover:opacity-80"
              >
                {t('Clear filters')}
              </button>
            )}
          </div>
        </Card>
      ) : (
        <Card padding={false} className="mos-rise overflow-hidden" >
          <ul className="divide-y divide-[var(--color-border)]">
            {visible.map((x) => (
              <li key={x.id}>
                <Link
                  href={`/workspace/${x.workspace_id}/tasks`}
                  className="group flex items-center gap-3 px-4 py-3 transition-colors duration-150 hover:bg-[var(--color-surface-secondary)]"
                >
                  <span
                    className={`h-1.5 w-1.5 shrink-0 rounded-full ${STATUS_DOT[x.status] ?? STATUS_DOT.todo}`}
                    aria-hidden="true"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-[var(--color-text-primary)]">{x.title}</span>
                    <span className="mt-0.5 block truncate text-xs text-[var(--color-text-muted)]">
                      {x.workspace_name}
                      {x.assignee_name ? ` · ${x.assignee_name}` : ''} · {t(STATUS_LABEL[x.status] ?? x.status)}
                    </span>
                  </span>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium tabular-nums ${
                      x.overdue
                        ? 'bg-[var(--color-danger)]/10 text-[var(--color-danger)]'
                        : 'bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)]'
                    }`}
                  >
                    {x.due_date ? fmtDate(x.due_date, { month: 'short', day: 'numeric' }) : t('No due date')}
                  </span>
                  <ChevronRight
                    className="hidden h-4 w-4 shrink-0 text-[var(--color-text-muted)] transition-transform duration-200 group-hover:translate-x-0.5 sm:block rtl:rotate-180 rtl:group-hover:-translate-x-0.5"
                    aria-hidden="true"
                  />
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  )
}
