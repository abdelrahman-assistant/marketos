'use client'

import { Eye } from 'lucide-react'
import { useRouter } from 'next/navigation'
import {
  PenSquare, Calendar, Target, FileText,
  Clock, CheckCircle, AlertCircle,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { StatusBadge } from './StatusBadge'
import { getPlatformLabel } from './PlatformSelector'
import { usePlatformName } from '@/components/PlatformProvider'
import type { DashboardData } from '@/lib/actions/dashboard'

interface DashboardContentProps {
  workspaceId: string
  data: DashboardData
  role?: 'owner' | 'editor' | 'viewer' | null
}

export function DashboardContent({ workspaceId, data, role }: DashboardContentProps) {
  const router = useRouter()
  const platformName = usePlatformName()
  const { totalContent, scheduledToday, publishedThisWeek, draftCount, todayContent, recentActivity, strategy } = data

  const hasContent = totalContent > 0
  const strategyComplete = strategy?.is_complete ?? false

  if (!hasContent && !strategyComplete) {
    return (
      <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
        {role === 'viewer' && (
          <div className="flex items-center gap-1.5 px-2 py-1 rounded-[var(--radius-md)] bg-[var(--color-warning)]/10 border border-[var(--color-warning)]/20 text-xs text-[var(--color-warning)] font-medium mb-4">
            <Eye className="h-3.5 w-3.5" />
            Viewing as client
          </div>
        )}
        <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-[var(--radius-lg)] bg-[var(--color-surface-secondary)]">
          <FileText className="h-8 w-8 text-[var(--color-text-muted)]" />
        </div>
        <h2 className="text-lg font-semibold text-[var(--color-text-primary)] mb-2">
          Welcome to {platformName}
        </h2>
        <p className="text-sm text-[var(--color-text-muted)] max-w-sm mb-8">
          Your marketing workspace is ready. Here is your getting-started checklist:
        </p>

        <div className="w-full max-w-md space-y-3 text-left">
          <ChecklistItem
            done={false}
            label="Complete your strategy"
            description="Define your brand, goals, and audience"
            actionLabel="Start"
            onAction={() => router.push('/strategy')}
          />
          <ChecklistItem
            done={false}
            label="Create your first post"
            description="Write, schedule, and publish content"
            actionLabel="Create"
            onAction={() => router.push('/content')}
          />
          <ChecklistItem
            done={false}
            label="Explore the calendar"
            description="See your content on a timeline"
            actionLabel="View"
            onAction={() => router.push('/calendar')}
          />
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {role === 'viewer' && (
        <div className="flex items-center gap-1.5 px-2 py-1 rounded-[var(--radius-md)] bg-[var(--color-warning)]/10 border border-[var(--color-warning)]/20 text-xs text-[var(--color-warning)] font-medium w-fit">
          <Eye className="h-3.5 w-3.5" />
          Viewing as client
        </div>
      )}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={FileText}
          label="Total content"
          value={totalContent}
          color="var(--color-primary)"
        />
        <StatCard
          icon={Calendar}
          label="Scheduled today"
          value={scheduledToday}
          color="var(--color-info)"
        />
        <StatCard
          icon={CheckCircle}
          label="Published this week"
          value={publishedThisWeek}
          color="var(--color-success)"
        />
        <StatCard
          icon={AlertCircle}
          label="Drafts"
          value={draftCount}
          color="var(--color-text-muted)"
        />
      </div>

      {todayContent.length > 0 && (
        <section>
          <h2 className="text-sm font-semibold text-[var(--color-text-primary)] mb-3 flex items-center gap-2">
            <Clock className="h-4 w-4 text-[var(--color-info)]" />
            Scheduled for today
          </h2>
          <div className="space-y-2">
            {todayContent.map((item) => (
              <button
                key={item.id}
                onClick={() => router.push(`/content?selected=${item.id}`)}
                className="w-full flex items-center gap-3 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-3 text-left cursor-pointer hover:bg-[var(--color-surface-hover)] transition-colors"
              >
                <StatusBadge status={item.status} />
                <span className="flex-1 text-sm font-medium text-[var(--color-text-primary)] truncate">
                  {item.title || item.caption || 'Untitled'}
                </span>
                <span className="text-xs text-[var(--color-text-muted)] shrink-0">
                  {getPlatformLabel(item.platform)}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {recentActivity.length > 0 && (
        <section>
          <h2 className="text-sm font-semibold text-[var(--color-text-primary)] mb-3">
            Recent activity
          </h2>
          <div className="space-y-1">
            {recentActivity.map((item) => (
              <button
                key={item.id}
                onClick={() => router.push(`/content?selected=${item.id}`)}
                className="w-full flex items-center gap-3 rounded-[var(--radius-md)] px-3 py-2 text-left cursor-pointer hover:bg-[var(--color-surface-hover)] transition-colors"
              >
                <StatusBadge status={item.status} />
                <span className="flex-1 text-sm text-[var(--color-text-primary)] truncate">
                  {item.title || item.caption || 'Untitled'}
                </span>
                <span className="text-xs text-[var(--color-text-muted)] shrink-0">
                  {new Date(item.updated_at).toLocaleDateString('en-US', {
                    month: 'short', day: 'numeric',
                  })}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      <div className="flex flex-wrap gap-3 pt-2">
        {role !== 'viewer' && (
          <Button onClick={() => router.push('/content')}>
            <PenSquare className="h-4 w-4" />
            New post
          </Button>
        )}
        <Button variant="secondary" onClick={() => router.push('/calendar')}>
          <Calendar className="h-4 w-4" />
          View calendar
        </Button>
        {!strategyComplete && role !== 'viewer' && (
          <Button variant="secondary" onClick={() => router.push('/strategy')}>
            <Target className="h-4 w-4" />
            Complete strategy
          </Button>
        )}
      </div>
    </div>
  )
}

function StatCard({
  icon: Icon, label, value, color,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  value: number
  color: string
}) {
  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
      <div className="flex items-center gap-2 mb-2">
        <span style={{ color }}>
          <Icon className="h-4 w-4" />
        </span>
        <span className="text-xs text-[var(--color-text-muted)]">{label}</span>
      </div>
      <p className="text-2xl font-bold text-[var(--color-text-primary)]">{value}</p>
    </div>
  )
}

function ChecklistItem({
  done, label, description, actionLabel, onAction,
}: {
  done: boolean
  label: string
  description: string
  actionLabel: string
  onAction: () => void
}) {
  return (
    <div className="flex items-center gap-3 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
      <div
        className={`h-5 w-5 shrink-0 rounded-full border-2 flex items-center justify-center ${
          done
            ? 'border-[var(--color-success)] bg-[var(--color-success)] text-white'
            : 'border-[var(--color-text-muted)]'
        }`}
      >
        {done && <CheckCircle className="h-3 w-3" />}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-[var(--color-text-primary)]">{label}</p>
        <p className="text-xs text-[var(--color-text-muted)]">{description}</p>
      </div>
      <Button variant="secondary" onClick={onAction}>
        {actionLabel}
      </Button>
    </div>
  )
}
