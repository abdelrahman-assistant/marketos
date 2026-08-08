import { Card } from '@/components/ui/Card'
import type { DashboardProgressData } from '@/lib/actions/dashboard'

const BAR_COLORS: Record<string, string> = {
  tasks: 'var(--color-primary)',
  content: 'var(--color-success)',
  campaigns: '#A78BFA',
}

export function DashboardProgress({ data }: { data: DashboardProgressData }) {
  const rows = [
    { key: 'tasks', label: 'Tasks', icon: null, progress: data.tasks, hint: 'Launching with Phase 04' },
    { key: 'content', label: 'Content', icon: null, progress: data.content, hint: 'Published out of total items' },
    { key: 'campaigns', label: 'Campaigns', icon: null, progress: data.campaigns, hint: 'Grouped from content' },
  ]

  return (
    <Card className="h-full">
      <h3 className="mb-5 text-sm font-semibold text-[var(--color-text-primary)]">
        Overall Progress
      </h3>
      <div className="space-y-5">
        {rows.map(({ key, label, progress, hint }) => (
          <div key={key}>
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="font-medium text-[var(--color-text-secondary)]">{label}</span>
              <span className="tabular-nums text-[var(--color-text-muted)]">{progress.percentage}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--color-surface-secondary)]">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{ width: `${progress.percentage}%`, backgroundColor: BAR_COLORS[key] }}
              />
            </div>
            <p className="mt-1 text-xs text-[var(--color-text-muted)]">
              {progress.completed} / {progress.total} completed · {hint}
            </p>
          </div>
        ))}
      </div>
    </Card>
  )
}