import { AlertTriangle, CheckCircle2, ClipboardList, FileText, Globe, Send, Target, Users } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import type { DashboardMetricsData } from '@/lib/actions/dashboard'

interface MetricDef {
  label: string
  icon: LucideIcon
  color: string
  value: number
}

export function DashboardMetrics({ data }: { data: DashboardMetricsData }) {
  const definitions: MetricDef[] = [
    { label: 'Open Tasks', icon: ClipboardList, color: 'text-[var(--color-info)]', value: data.open_tasks },
    { label: 'Overdue Tasks', icon: AlertTriangle, color: 'text-[var(--color-danger)]', value: data.overdue_tasks },
    { label: 'Completed Tasks', icon: CheckCircle2, color: 'text-[var(--color-success)]', value: data.completed_tasks },
    { label: 'Team Members', icon: Users, color: 'text-[var(--color-primary)]', value: data.members },
    { label: 'Content Drafts', icon: FileText, color: 'text-[#A78BFA]', value: data.content_drafts },
    { label: 'Content Scheduled', icon: Send, color: 'text-[var(--color-warning)]', value: data.content_scheduled },
    { label: 'Content Published', icon: Globe, color: 'text-[var(--color-success)]', value: data.content_published },
    { label: 'Campaigns', icon: Target, color: 'text-[var(--color-primary)]', value: data.campaigns },
  ]

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-8">
      {definitions.map(({ label, icon: Icon, color, value }) => (
        <Card key={label} className="p-4">
          <span className={`inline-flex items-center gap-1.5 ${color}`}>
            <Icon className="h-4 w-4" />
          </span>
          <p className="mt-2 text-2xl font-bold tabular-nums text-[var(--color-text-primary)]">
            {value}
          </p>
          <p className="mt-0.5 truncate text-xs text-[var(--color-text-muted)]">{label}</p>
        </Card>
      ))}
    </div>
  )
}