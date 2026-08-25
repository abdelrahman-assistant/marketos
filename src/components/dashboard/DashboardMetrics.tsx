'use client'

import { AlertTriangle, CheckCircle2, ClipboardList, FileText, Globe, Send, Target, Users } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { DashboardMetricsData } from '@/lib/actions/dashboard'
import { useI18n } from '@/components/I18nProvider'

interface MetricDef {
  label: string
  icon: LucideIcon
  color: string
  tint: string
  border: string
  value: number
  tier: 'hero' | 'secondary' | 'standard'
}

export function DashboardMetrics({ data }: { data: DashboardMetricsData }) {
  const { t } = useI18n()
  const definitions: MetricDef[] = [
    {
      label: 'Overdue Tasks',
      icon: AlertTriangle,
      color: 'text-[var(--color-danger)]',
      tint: 'bg-[var(--color-danger)]/5',
      border: 'border-[var(--color-danger)]/15',
      value: data.overdue_tasks,
      tier: 'hero',
    },
    {
      label: 'Open Tasks',
      icon: ClipboardList,
      color: 'text-[var(--ph-gold)]',
      tint: 'bg-[var(--ph-gold)]/5',
      border: 'border-[var(--ph-gold)]/15',
      value: data.open_tasks,
      tier: 'secondary',
    },
    {
      label: 'Completed Tasks',
      icon: CheckCircle2,
      color: 'text-[var(--color-success)]',
      tint: 'bg-[var(--color-surface-secondary)]',
      border: 'border-[var(--color-border)]',
      value: data.completed_tasks,
      tier: 'standard',
    },
    {
      label: 'Team Members',
      icon: Users,
      color: 'text-[var(--ph-gold)]',
      tint: 'bg-[var(--color-surface-secondary)]',
      border: 'border-[var(--color-border)]',
      value: data.members,
      tier: 'standard',
    },
    {
      label: 'Content Drafts',
      icon: FileText,
      color: 'text-[var(--ph-gold)]',
      tint: 'bg-[var(--ph-gold)]/5',
      border: 'border-[var(--ph-gold)]/15',
      value: data.content_drafts,
      tier: 'standard',
    },
    {
      label: 'In Review',
      icon: Send,
      color: 'text-[var(--ph-gold)]',
      tint: 'bg-[var(--color-surface-secondary)]',
      border: 'border-[var(--color-border)]',
      value: data.content_in_review,
      tier: 'standard',
    },
    {
      label: 'Content Ready',
      icon: Globe,
      color: 'text-[var(--color-success)]',
      tint: 'bg-[var(--color-surface-secondary)]',
      border: 'border-[var(--color-border)]',
      value: data.content_ready,
      tier: 'standard',
    },
    {
      label: 'Campaigns',
      icon: Target,
      color: 'text-[var(--ph-gold)]',
      tint: 'bg-[var(--color-surface-secondary)]',
      border: 'border-[var(--color-border)]',
      value: data.campaigns,
      tier: 'standard',
    },
  ]

  const hero = definitions.filter((d) => d.tier === 'hero')
  const secondary = definitions.filter((d) => d.tier === 'secondary')
  const rest = definitions.filter((d) => d.tier === 'standard')

  return (
    <div className="space-y-3">
      {hero.map(({ label, icon: Icon, color, tint, border, value }) => (
        <div
          key={label}
          className={`flex items-center gap-4 rounded-[var(--radius-lg)] border ${border} ${tint} p-5 sm:p-6`}
        >
          <span className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-white/60 dark:bg-white/5 ${color}`}>
            <Icon className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className={`font-display text-3xl font-semibold tabular-nums sm:text-4xl ${color}`}>
              {value}
            </p>
            <p className="mt-0.5 text-sm font-medium text-[var(--color-text-secondary)]">{t(label)}</p>
          </div>
        </div>
      ))}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {secondary.map(({ label, icon: Icon, color, tint, border, value }) => (
          <div
            key={label}
            className={`rounded-[var(--radius-lg)] border ${border} ${tint} p-4`}
          >
            <span className={`inline-flex items-center gap-1.5 ${color}`}>
              <Icon className="h-4 w-4" />
            </span>
            <p className={`mt-2 font-display text-2xl font-semibold tabular-nums ${color}`}>
              {value}
            </p>
            <p className="mt-0.5 truncate text-xs font-medium text-[var(--color-text-secondary)]">{t(label)}</p>
          </div>
        ))}
        {rest.map(({ label, icon: Icon, color, tint, border, value }) => (
          <div
            key={label}
            className={`rounded-[var(--radius-lg)] border ${border} ${tint} p-4`}
          >
            <span className={`inline-flex items-center gap-1.5 ${color}`}>
              <Icon className="h-4 w-4" />
            </span>
            <p className="mt-2 font-display text-2xl font-semibold tabular-nums text-[var(--color-text-primary)]">
              {value}
            </p>
            <p className="mt-0.5 truncate text-xs font-medium text-[var(--color-text-secondary)]">{t(label)}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
