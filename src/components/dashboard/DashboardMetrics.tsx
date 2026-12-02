'use client'

import Link from 'next/link'
import { CalendarClock, ClipboardList, FileText, Lightbulb, Send, Users, TrendingUp } from 'lucide-react'
import type { DashboardMetricsData } from '@/lib/actions/dashboard'
import { useI18n } from '@/components/I18nProvider'

interface DashboardMetricsProps {
  data: DashboardMetricsData
  workspaceId?: string
}

const CHIP_ON = 'bg-[var(--color-primary)]/10 text-[var(--color-primary)]'
const CHIP_OFF = 'bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)]'

export function DashboardMetrics({ data, workspaceId }: DashboardMetricsProps) {
  const { t } = useI18n()
  const baseUrl = workspaceId ? `/workspace/${workspaceId}` : ''

  const kpis = [
    {
      label: t('Posts'),
      value: data.posts_total,
      icon: FileText,
      subStat: `${data.content_drafts} ${data.content_drafts === 1 ? t('draft') : t('drafts')}`,
      href: `${baseUrl}/content`,
    },
    {
      label: t('Scheduled'),
      value: data.posts_scheduled,
      icon: CalendarClock,
      subStat: t('Waiting to publish'),
      href: `${baseUrl}/calendar`,
    },
    {
      label: t('Published'),
      value: data.posts_published,
      icon: Send,
      subStat: `${data.content_in_review} ${t('in review')}`,
      href: `${baseUrl}/content`,
    },
    {
      label: t('Open ideas'),
      value: data.ideas_open,
      icon: Lightbulb,
      subStat: t('On the Create board'),
      href: `${baseUrl}/create`,
    },
    {
      label: t('Open Tasks'),
      value: data.open_tasks,
      icon: ClipboardList,
      subStat: `${data.completed_tasks} ${t('completed')}`,
      href: `${baseUrl}/tasks`,
    },
    {
      label: t('Team Members'),
      value: data.members,
      icon: Users,
      subStat: t('Active workspace'),
      href: `${baseUrl}/members`,
    },
  ]

  return (
    <div className="grid w-full grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
      {kpis.map((kpi) => {
        const Icon = kpi.icon
        const filled = kpi.value > 0
        const body = (
          <>
            <div className="flex items-start justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-secondary)]">
                {kpi.label}
              </span>
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius-sm)] ${
                  filled ? CHIP_ON : CHIP_OFF
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </div>
            <p
              className={`mt-3 text-[26px] font-semibold leading-none tracking-tight tabular-nums ${
                filled ? 'text-[var(--color-text-primary)]' : 'text-[var(--color-text-muted)]'
              }`}
            >
              {kpi.value}
            </p>
            <p className="mt-2 flex items-center gap-1 text-[11px] text-[var(--color-text-muted)]">
              <TrendingUp className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span className="truncate">{kpi.subStat}</span>
            </p>
          </>
        )

        const className =
          'group flex flex-col rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 shadow-[var(--shadow-sm)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-md)] sm:p-5'

        return workspaceId ? (
          <Link key={kpi.label} href={kpi.href} className={className}>
            {body}
          </Link>
        ) : (
          <div key={kpi.label} className={className}>
            {body}
          </div>
        )
      })}
    </div>
  )
}
