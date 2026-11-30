'use client'

import Link from 'next/link'
import { ClipboardList, FileText, Target, Users, TrendingUp } from 'lucide-react'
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
      label: t('Open Tasks'),
      value: data.open_tasks,
      icon: ClipboardList,
      subStat: `${data.completed_tasks} ${t('completed')}`,
      href: `${baseUrl}/tasks`,
    },
    {
      label: t('Content Ready'),
      value: data.content_ready,
      icon: FileText,
      subStat: `${data.content_in_review} ${t('in review')}`,
      href: `${baseUrl}/content`,
    },
    {
      label: t('Active Campaigns'),
      value: data.campaigns,
      icon: Target,
      subStat: `${data.content_ready + data.content_in_review} ${t('posts ready')}`,
      href: `${baseUrl}/strategy`,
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
    <div className="grid w-full grid-cols-2 gap-px overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-border)] shadow-[var(--shadow-sm)] lg:grid-cols-4">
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
          'group flex flex-col bg-[var(--color-surface)] p-4 transition-colors duration-200 hover:bg-[var(--color-surface-secondary)] sm:p-5'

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
