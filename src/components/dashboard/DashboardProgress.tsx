'use client'

import { Card } from '@/components/ui/Card'
import type { DashboardProgressData } from '@/lib/actions/dashboard'
import { useI18n } from '@/components/I18nProvider'


const BAR_COLORS: Record<string, string> = {
  tasks: 'var(--ph-gold)',
  content: 'var(--color-success)',
  campaigns: 'var(--ph-gold-light)',
}

export function DashboardProgress({ data }: { data: DashboardProgressData }) {
  const { t } = useI18n()
  const rows = [
    { key: 'tasks', label: 'Tasks', progress: data.tasks, hint: 'Launching with Phase 04' },
    { key: 'content', label: 'Content', progress: data.content, hint: 'Published out of total items' },
    { key: 'campaigns', label: 'Campaigns', progress: data.campaigns, hint: 'Grouped from content' },
  ]

  const featured = rows[0]

  return (
    <Card className="h-full">
      <h3 className="mb-5 text-sm font-semibold text-[var(--color-text-primary)]">
        {t('Overall Progress')}
      </h3>

      <div className="mb-6 flex items-baseline gap-2">
        <span className="font-display text-4xl font-semibold tabular-nums text-[var(--ph-gold)]">
          {featured.progress.percentage}%
        </span>
        <span className="text-sm text-[var(--color-text-muted)]">{t('tasks complete')}</span>
      </div>

      <div className="space-y-5">
        {rows.map(({ key, label, progress, hint }) => (
          <div key={key}>
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="font-medium text-[var(--color-text-secondary)]">{t(label)}</span>
              <span className="tabular-nums font-medium text-[var(--color-text-muted)]">
                {progress.completed}/{progress.total}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--color-surface-secondary)]">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{ width: `${progress.percentage}%`, backgroundColor: BAR_COLORS[key] }}
              />
            </div>
              <p className="mt-1.5 text-xs text-[var(--color-text-muted)]">
              {t(hint)}
            </p>
          </div>
        ))}
      </div>
    </Card>
  )
}
