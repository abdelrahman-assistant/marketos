import { Users, Building2, CreditCard, DollarSign, FileText, AlertCircle } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { OwnerPageHeader } from './OwnerPageHeader'
import { getAdminOverview } from '@/lib/actions/admin'

function formatNum(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`
  return n.toLocaleString()
}

export default async function OwnerOverviewPage() {
  let data: Awaited<ReturnType<typeof getAdminOverview>> | null = null
  let error: string | null = null

  try {
    data = await getAdminOverview()
  } catch (e) {
    error = e instanceof Error ? e.message : 'Failed to load data'
  }

  if (error) {
    return (
      <div>
        <OwnerPageHeader title="Overview" description="Platform-wide summary at a glance." />
        <div className="flex items-center gap-2 p-4 rounded-[var(--radius-md)] bg-[var(--color-danger)]/10 text-sm text-[var(--color-danger)]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      </div>
    )
  }

  const stats = [
    { label: 'Total Users', value: data ? formatNum(data.totalUsers) : '—', icon: Users, color: 'var(--color-info)' },
    { label: 'Active Workspaces', value: data ? formatNum(data.activeWorkspaces) : '—', icon: Building2, color: 'var(--color-primary)' },
    { label: 'Active Subscriptions', value: data ? formatNum(data.activeSubscriptions) : '—', icon: CreditCard, color: 'var(--color-success)' },
    { label: 'Monthly Revenue', value: data ? `${formatNum(data.monthlyRevenue)} EGP` : '—', icon: DollarSign, color: 'var(--color-warning)' },
    { label: 'AI Generations Today', value: '—', icon: FileText, color: 'var(--color-accent)' },
    { label: 'Content Published', value: data ? formatNum(data.totalContentPublished) : '—', icon: FileText, color: 'var(--color-text-muted)' },
  ]

  return (
    <div>
      <OwnerPageHeader title="Overview" description="Platform-wide summary at a glance." />
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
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
    </div>
  )
}
