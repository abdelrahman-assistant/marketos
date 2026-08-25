import { Users, Activity, TrendingUp, TrendingDown, CreditCard } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { LineChart, BarChart } from '@/components/admin/AdminCharts'
import { getAdminAnalytics } from '@/lib/actions/admin'

export default async function AnalyticsPage() {
  const data = await getAdminAnalytics()

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat('en-EG', {
      style: 'currency',
      currency: 'EGP',
      minimumFractionDigits: 0,
    }).format(amount)

  const newUsersSeries = data.new_users_series.map((p) => ({ date: p.date, value: p.count }))
  const revenueSeries = data.revenue_series.map((p) => ({ date: p.date, value: p.count }))
  const maxPlan = Math.max(1, ...data.plan_distribution.map((p) => p.count))

  return (
    <div className="min-h-screen space-y-6 p-4 lg:p-6">
      <div className="space-y-4">
        <h1 className="text-2xl font-bold text-[var(--color-text-primary)]">Analytics</h1>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card className="glass-card">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)]/10 text-[var(--color-primary)]">
                <Users className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs text-[var(--color-text-muted)] uppercase tracking-wider">Total Users</p>
                <p className="text-2xl font-bold text-[var(--color-text-primary)]">{data.total_users}</p>
              </div>
            </div>
          </Card>

          <Card className="glass-card">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-success)]/10 text-[var(--color-success)]">
                <Activity className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs text-[var(--color-text-muted)] uppercase tracking-wider">Active (M/W/M)</p>
                <p className="text-2xl font-bold text-[var(--color-text-primary)]">
                  {data.active_month}
                  <span className="ml-1 text-sm font-normal text-[var(--color-text-muted)]">
                    /{data.active_week}/{data.active_today}
                  </span>
                </p>
              </div>
            </div>
          </Card>

          <Card className="glass-card">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)]/10 text-[var(--color-primary)]">
                <TrendingUp className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs text-[var(--color-text-muted)] uppercase tracking-wider">Conversion</p>
                <p className="text-2xl font-bold text-[var(--color-text-primary)]">{data.conversion_rate}%</p>
                <p className="text-xs text-[var(--color-text-muted)]">Free → Paid</p>
              </div>
            </div>
          </Card>

          <Card className="glass-card">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-warning)]/10 text-[var(--color-warning)]">
                <TrendingDown className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs text-[var(--color-text-muted)] uppercase tracking-wider">Churn</p>
                <p className="text-2xl font-bold text-[var(--color-text-primary)]">{data.churn_rate}%</p>
              </div>
            </div>
          </Card>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="glass-card">
          <h3 className="mb-4 text-sm font-medium text-[var(--color-text-muted)] uppercase tracking-wider">New Users (30d)</h3>
          <LineChart data={newUsersSeries} />
        </Card>

        <Card className="glass-card">
          <h3 className="mb-4 text-sm font-medium text-[var(--color-text-muted)] uppercase tracking-wider">Revenue (30d)</h3>
          <BarChart data={revenueSeries} color="var(--color-success)" />
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="glass-card">
          <h3 className="mb-4 text-sm font-medium text-[var(--color-text-muted)] uppercase tracking-wider">Plan Distribution</h3>
          <div className="space-y-3">
            {data.plan_distribution.map((p) => (
              <div key={p.plan} className="flex items-center gap-3">
                <span className="w-20 text-sm capitalize text-[var(--color-text-secondary)]">{p.plan}</span>
                <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[var(--color-surface-secondary)]">
                  <div
                    className="h-full rounded-full bg-[var(--color-primary)]"
                    style={{ width: `${Math.round((p.count / maxPlan) * 100)}%` }}
                  />
                </div>
                <span className="w-10 text-right text-sm text-[var(--color-text-secondary)]">{p.count}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="glass-card">
          <h3 className="mb-4 text-sm font-medium text-[var(--color-text-muted)] uppercase tracking-wider">Top Users by Workspaces</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-[var(--color-border)]">
                  <th className="px-3 py-2 text-xs font-medium uppercase tracking-wider text-[var(--color-text-muted)]">User</th>
                  <th className="px-3 py-2 text-xs font-medium uppercase tracking-wider text-[var(--color-text-muted)]">Plan</th>
                  <th className="px-3 py-2 text-right text-xs font-medium uppercase tracking-wider text-[var(--color-text-muted)]">Workspaces</th>
                </tr>
              </thead>
              <tbody>
                {data.top_users.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="px-3 py-6 text-center text-sm text-[var(--color-text-muted)]">No data</td>
                  </tr>
                ) : (
                  data.top_users.map((u) => (
                    <tr key={u.user_id} className="border-b border-[var(--color-border)]">
                      <td className="px-3 py-3 text-sm text-[var(--color-text-primary)]">
                        {u.display_name || u.email.split('@')[0]}
                        <span className="block text-xs text-[var(--color-text-muted)]">{u.email}</span>
                      </td>
                      <td className="px-3 py-3 text-sm capitalize text-[var(--color-text-secondary)]">{u.plan}</td>
                      <td className="px-3 py-3 text-right text-sm text-[var(--color-text-secondary)]">{u.workspaces}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      <Card className="glass-card">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)]/10 text-[var(--color-primary)]">
            <CreditCard className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs text-[var(--color-text-muted)] uppercase tracking-wider">Total Revenue</p>
            <p className="text-2xl font-bold text-[var(--color-text-primary)]">{formatCurrency(data.total_revenue)}</p>
          </div>
        </div>
      </Card>
    </div>
  )
}
