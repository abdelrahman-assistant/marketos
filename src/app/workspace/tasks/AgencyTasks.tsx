'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { ChevronRight, ClipboardList } from 'lucide-react'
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

export function AgencyTasks({ tasks, clients }: { tasks: AgencyTask[]; clients: { id: string; name: string }[] }) {
  const { t, dir } = useI18n()
  const [client, setClient] = useState('all')
  const [onlyOverdue, setOnlyOverdue] = useState(false)

  const visible = useMemo(
    () => tasks.filter((x) => (client === 'all' || x.workspace_id === client) && (!onlyOverdue || x.overdue)),
    [tasks, client, onlyOverdue],
  )
  const overdueCount = tasks.filter((x) => x.overdue).length

  return (
    <div dir={dir} className="space-y-5">
      <section>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--color-text-primary)]">{t('All tasks')}</h1>
        <p className="mt-1.5 text-sm text-[var(--color-text-muted)]">{t('Open tasks across all your clients.')}</p>
      </section>

      <div className="flex flex-wrap items-center gap-2">
        <select
          value={client}
          onChange={(e) => setClient(e.target.value)}
          aria-label={t('Filter by client')}
          className="h-10 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-sm text-[var(--color-text-primary)]"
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
          className={`h-10 rounded-[var(--radius-md)] border px-3 text-sm font-medium transition-colors ${
            onlyOverdue
              ? 'border-[var(--color-danger)] bg-[var(--color-danger)]/10 text-[var(--color-danger)]'
              : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)]'
          }`}
        >
          {t('Overdue only')} ({overdueCount})
        </button>
      </div>

      {visible.length === 0 ? (
        <Card>
          <div className="flex flex-col items-center py-10 text-center">
            <ClipboardList className="mb-3 h-8 w-8 text-[var(--color-text-muted)]" />
            <p className="text-sm text-[var(--color-text-muted)]">{t('No open tasks.')}</p>
          </div>
        </Card>
      ) : (
        <Card padding={false}>
          <ul className="divide-y divide-[var(--color-border)]">
            {visible.map((x) => (
              <li key={x.id}>
                <Link
                  href={`/workspace/${x.workspace_id}/tasks`}
                  className="flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-[var(--color-surface-secondary)]"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-[var(--color-text-primary)]">{x.title}</span>
                    <span className="mt-0.5 block truncate text-xs text-[var(--color-text-muted)]">
                      {x.workspace_name}
                      {x.assignee_name ? ` · ${x.assignee_name}` : ''} · {t(STATUS_LABEL[x.status] ?? x.status)}
                    </span>
                  </span>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium tabular-nums ${
                      x.overdue
                        ? 'bg-[var(--color-danger)]/10 text-[var(--color-danger)]'
                        : 'bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)]'
                    }`}
                  >
                    {x.due_date ? fmtDate(x.due_date, { month: 'short', day: 'numeric' }) : t('No due date')}
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-[var(--color-text-muted)] rtl:rotate-180" />
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  )
}
