'use client'

import Link from 'next/link'
import {
  ClipboardList,
  FileText,
  Target,
  Users,
  ArrowUpRight,
  TrendingUp,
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
      color: 'text-indigo-500',
      bg: 'bg-indigo-500/10',
    },
    {
      label: t('Content Ready'),
      value: data.content_ready,
      icon: FileText,
      subStat: `${data.content_in_review} ${t('in review')}`,
      href: `${baseUrl}/content`,
      actionLabel: t('View all'),
      color: 'text-amber-500',
      bg: 'bg-amber-500/10',
    },
    {
      label: t('Active Campaigns'),
      value: data.campaigns,
      icon: Target,
      subStat: `${data.content_ready + data.content_in_review} ${t('posts ready')}`,
      href: `${baseUrl}/strategy`,
      actionLabel: t('View all'),
      color: 'text-[var(--color-primary)]',
      bg: 'bg-[var(--color-primary)]/10',
    },
    {
      label: t('Team Members'),
      value: data.members,
      icon: Users,
      subStat: t('Active workspace'),
      href: `${baseUrl}/members`,
      actionLabel: t('Manage'),
      color: 'text-emerald-500',
      bg: 'bg-emerald-500/10',
    },
  ]

  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 w-full">
      {kpis.map((kpi, idx) => {
        const Icon = kpi.icon
        return (
          <div
            key={idx}
            className="group flex flex-col justify-between rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-xs hover:shadow-md hover:border-[var(--color-primary)]/40 transition-all duration-300 relative overflow-hidden"
          >
            {/* Subtle decorative background gradient */}
            <div className={`absolute -right-4 -top-4 w-24 h-24 rounded-full ${kpi.bg} blur-2xl opacity-50 group-hover:opacity-80 transition-opacity`} />
            
            <div className="relative z-10">
              <div className="flex items-center justify-between text-[var(--color-text-muted)] mb-3">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-text-secondary)]">
                  {kpi.label}
                </span>
                <div className={`p-2 rounded-[var(--radius-md)] ${kpi.bg}`}>
                  <Icon className={`h-4 w-4 ${kpi.color}`} />
                </div>
              </div>
              <div className="flex items-end gap-3 mt-1">
                <span className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[var(--color-text-primary)] tabular-nums leading-none">
                  {kpi.value}
                </span>
              </div>
            </div>

            <div className="relative z-10 mt-5 flex items-center justify-between pt-4 border-t border-[var(--color-border)]/60 text-xs">
              <div className="flex items-center gap-1.5">
                <TrendingUp className="w-3 h-3 text-[var(--color-text-muted)]" />
                <span className="text-[11px] font-medium text-[var(--color-text-secondary)] truncate">
                  {kpi.subStat}
                </span>
              </div>
              {workspaceId && (
                <Link
                  href={kpi.href}
                  className="text-[11px] font-bold text-[var(--color-primary)] hover:text-[var(--color-primary-hover)] flex items-center gap-0.5 shrink-0 opacity-80 group-hover:opacity-100 transition-opacity"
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
