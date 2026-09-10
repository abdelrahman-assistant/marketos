'use client'

import Link from 'next/link'
import {
  ClipboardList,
  FileText,
  Target,
  Users,
  ArrowUpRight,
} from 'lucide-react'
import type { DashboardMetricsData } from '@/lib/actions/dashboard'
import { useI18n } from '@/components/I18nProvider'

interface DashboardMetricsProps {
  data: DashboardMetricsData
  workspaceId?: string
}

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
      actionLabel: t('View all'),
    },
    {
      label: t('Content Ready'),
      value: data.content_ready,
      icon: FileText,
      subStat: `${data.content_in_review} ${t('in review')}`,
      href: `${baseUrl}/content`,
      actionLabel: t('View all'),
    },
    {
      label: t('Active Campaigns'),
      value: data.campaigns,
      icon: Target,
      subStat: `${data.content_ready + data.content_in_review} ${t('posts ready')}`,
      href: `${baseUrl}/strategy`,
      actionLabel: t('View all'),
    },
    {
      label: t('Team Members'),
      value: data.members,
      icon: Users,
      subStat: t('Active workspace'),
      href: `${baseUrl}/members`,
      actionLabel: t('Manage'),
    },
  ]

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 w-full">
      {kpis.map((kpi, idx) => {
        const Icon = kpi.icon
        return (
          <div
            key={idx}
            className="flex flex-col justify-between rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-5 shadow-xs transition-colors"
          >
            <div>
              <div className="flex items-center justify-between text-[var(--color-text-muted)]">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                  {kpi.label}
                </span>
                <Icon className="h-4 w-4 text-[var(--color-text-muted)]" />
              </div>
              <div className="mt-2.5 text-2xl sm:text-3xl font-bold tracking-tight text-[var(--color-text-primary)] tabular-nums">
                {kpi.value}
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between pt-3 border-t border-[var(--color-border)]/60 text-xs">
              <span className="text-[11px] text-[var(--color-text-muted)] truncate">
                {kpi.subStat}
              </span>
              {workspaceId && (
                <Link
                  href={kpi.href}
                  className="text-[11px] font-medium text-[var(--color-primary)] hover:underline flex items-center gap-0.5 shrink-0"
                >
                  <span>{kpi.actionLabel}</span>
                  <ArrowUpRight className="h-3 w-3" />
                </Link>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
