import { ExternalLink } from 'lucide-react'
import Link from 'next/link'
import { GlassCard } from './GlassCard'

interface Activity {
  action: string
  target_type: string
  target_id: string | null
  created_at: string
  metadata?: Record<string, unknown> | null
}

function getActivityIcon(action: string, targetType: string): { icon: string; color: string } {
  const a = action.toLowerCase()
  const t = targetType.toLowerCase()
  if (a.includes('create') || a.includes('register')) return { icon: '●', color: 'var(--color-success)' }
  if (a.includes('delete') || a.includes('cancel') || a.includes('fail')) return { icon: '●', color: 'var(--color-danger)' }
  if (a.includes('update') || a.includes('change') || a.includes('upgrade') || a.includes('downgrade')) return { icon: '●', color: 'var(--color-warning)' }
  if (a.includes('publish') || a.includes('post')) return { icon: '●', color: 'var(--color-info)' }
  if (t.includes('payment') || a.includes('payment')) return { icon: '●', color: 'var(--color-success)' }
  if (t.includes('support') || t.includes('ticket')) return { icon: '●', color: 'var(--color-accent)' }
  return { icon: '●', color: 'var(--color-text-muted)' }
}

function formatTime(dateStr: string): string {
  const now = Date.now()
  const date = new Date(dateStr).getTime()
  const diffMs = now - date
  const diffMins = Math.floor(diffMs / 60000)
  if (diffMins < 1) return 'now'
  if (diffMins < 60) return `${diffMins}m`
  const diffHours = Math.floor(diffMins / 60)
  if (diffHours < 24) return `${diffHours}h`
  const diffDays = Math.floor(diffHours / 24)
  if (diffDays < 7) return `${diffDays}d`
  return new Date(dateStr).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

interface ActivityTimelineProps {
  activities: Activity[]
}

export function ActivityTimeline({ activities }: ActivityTimelineProps) {
  return (
    <div className="space-y-0">
      {activities.map((log, i) => {
        const { icon, color } = getActivityIcon(log.action, log.target_type)
        const isLast = i === activities.length - 1
        return (
          <div key={i} className="flex gap-3 relative">
            {!isLast && (
              <div className="absolute left-[7px] top-[18px] bottom-0 w-px bg-[var(--color-border)]" />
            )}
            <div className="flex flex-col items-center shrink-0 pt-1.5">
              <span className="h-3.5 w-3.5 rounded-full flex items-center justify-center text-[6px]" style={{ backgroundColor: `${color}20`, color }}>
                {icon}
              </span>
            </div>
            <div className="flex-1 pb-4 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-[13px] text-[var(--color-text-primary)] font-medium capitalize truncate">
                  {log.action.replace(/_/g, ' ')}
                </span>
                <span className="text-[11px] px-1.5 py-0.5 rounded-md bg-[var(--color-surface-secondary)] text-[var(--color-text-muted)] capitalize shrink-0">
                  {log.target_type.replace(/_/g, ' ')}
                </span>
                <span className="text-[11px] text-[var(--color-text-muted)] ml-auto shrink-0">
                  {formatTime(log.created_at)}
                </span>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}

interface ActivityCardProps {
  activities: Activity[]
  href: string
}

export function ActivityCard({ activities, href }: ActivityCardProps) {
  return (
    <GlassCard>
      <div className="flex items-center justify-between mb-5">
        <h3 className="text-sm font-semibold text-[var(--color-text-primary)]">Recent Activity</h3>
        <Link
          href={href}
          className="flex items-center gap-1 text-[11px] font-medium text-[var(--color-primary)] hover:underline"
        >
          View all <ExternalLink className="h-3 w-3" />
        </Link>
      </div>
      {activities.length > 0 ? (
        <ActivityTimeline activities={activities} />
      ) : (
        <p className="text-sm text-[var(--color-text-muted)] py-8 text-center">No recent activity</p>
      )}
    </GlassCard>
  )
}
