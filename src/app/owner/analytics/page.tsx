import { TrendingUp, Globe, AlertCircle } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { OwnerPageHeader } from '../OwnerPageHeader'
import { getAdminAnalytics } from '@/lib/actions/admin'

function formatNum(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`
  return n.toLocaleString()
}

export default async function OwnerAnalyticsPage() {
  let data: Awaited<ReturnType<typeof getAdminAnalytics>> | null = null
  let error: string | null = null

  try {
    data = await getAdminAnalytics()
  } catch (e) {
    error = e instanceof Error ? e.message : 'Failed to load data'
  }

  if (error) {
    return (
      <div>
        <OwnerPageHeader title="Platform Analytics" description="Aggregated performance metrics across all workspaces." />
        <div className="flex items-center gap-2 p-4 rounded-[var(--radius-md)] bg-[var(--color-danger)]/10 text-sm text-[var(--color-danger)]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      </div>
    )
  }

  const stats = [
    { label: 'Published Posts', value: data ? formatNum(data.totalPublished) : '—', icon: TrendingUp, color: 'var(--color-info)' },
    { label: 'Failed Posts', value: data ? formatNum(data.totalFailed) : '—', icon: TrendingUp, color: 'var(--color-danger)' },
    { label: 'Active Platforms', value: data ? (data.activePlatforms.length || '—') : '—', icon: Globe, color: 'var(--color-primary)' },
  ]

  return (
    <div>
      <OwnerPageHeader title="Platform Analytics" description="Aggregated performance metrics across all workspaces." />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        {stats.map((s) => {
          const Icon = s.icon
          return (
            <Card key={s.label}>
              <div className="flex items-center gap-2 mb-3">
                <span style={{ color: s.color }}>
                  <Icon className="h-4 w-4" />
                </span>
                <span className="text-xs text-[var(--color-text-muted)]">{s.label}</span>
              </div>
              <p className="text-xl font-bold text-[var(--color-text-primary)]">{s.value}</p>
            </Card>
          )
        })}
      </div>
      {data && data.activePlatforms.length > 0 && (
        <Card>
          <h3 className="text-sm font-semibold text-[var(--color-text-primary)] mb-3">Platforms</h3>
          <div className="flex flex-wrap gap-2">
            {data.activePlatforms.map((p) => (
              <span key={p} className="text-xs px-2 py-1 rounded-full bg-[var(--color-primary)]/10 text-[var(--color-primary)] capitalize">{p}</span>
            ))}
          </div>
        </Card>
      )}
      {data && data.activePlatforms.length === 0 && (
        <Card>
          <div className="flex items-center justify-center py-12">
            <p className="text-sm text-[var(--color-text-muted)]">No published posts yet.</p>
          </div>
        </Card>
      )}
    </div>
  )
}
