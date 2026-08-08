import { History } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import type { DashboardActivityItem } from '@/lib/actions/dashboard'

const STATUS_LABELS: Record<string, string> = {
  draft: 'Draft',
  scheduled: 'Scheduled',
  published: 'Published',
}

export function DashboardActivity({ items }: { items: DashboardActivityItem[] }) {
  const today = new Date().toDateString()

  const formatted = items.map((item) => {
    const date = new Date(item.timestamp)
    const timeAgo =
      date.toDateString() === today
        ? date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
        : date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
    return { ...item, timeAgo }
  })

  return (
    <Card className="h-full">
      <h3 className="mb-4 text-sm font-semibold text-[var(--color-text-primary)]">
        Recent Activity
      </h3>
      {formatted.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-10 text-center">
          <History className="h-6 w-6 text-[var(--color-text-muted)]" />
          <p className="text-xs text-[var(--color-text-muted)]">
            No activity yet
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-[var(--color-border)]">
          {formatted.map((item) => (
            <li key={item.id} className="flex items-center justify-between gap-3 py-3">
              <span className="min-w-0 truncate text-sm text-[var(--color-text-secondary)]">
                {item.title}
              </span>
              <span className="flex shrink-0 items-center gap-2">
                <span className="rounded-full border border-[var(--color-border)] px-2 py-0.5 text-[10px] uppercase tracking-wide text-[var(--color-text-muted)]">
                  {STATUS_LABELS[item.type] ?? item.type}
                </span>
                <span className="text-xs tabular-nums text-[var(--color-text-muted)]">
                  {item.timeAgo}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}