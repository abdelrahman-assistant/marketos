import { Users, Activity, TrendingUp, TrendingDown, CreditCard } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { LineChart, BarChart } from '@/components/admin/AdminCharts'
import { getAdminAnalytics } from '@/lib/actions/admin'
import { must, mustAsync } from '@/lib/action-result'
import { Tx } from '@/components/Tx'

export default async function AnalyticsPage() {
  const data = must(await getAdminAnalytics())

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat('en-US').format(amount)

  const newUsersSeries = data.new_users_series.map((p) => ({ date: p.date, value: p.count }))
  const revenueSeries = data.revenue_series.map((p) => ({ date: p.date, value: p.count }))
  const maxPlan = Math.max(1, ...data.plan_distribution.map((p) => p.count))

  return (
    <div className="min-h-screen space-y-6 p-4 lg:p-6">
      <div className="space-y-4">
        <h1 className="text-2xl font-bold tracking-tight text-[var(--color-text-primary)] text-balance">
          <Tx s="Analytics" />
        </h1>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card className="glass-card shadow-xs transition-shadow hover:shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)]/10 text-[var(--color-primary)]">
                <Users className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-xs text-[var(--color-text-muted)] uppercase tracking-wider"><Tx s="Total Users" /></p>
                <p className="text-2xl font-bold tracking-tight text-[var(--color-text-primary)] tabular-nums">{data.total_users}</p>
              </div>
            </div>
          </Card>

          <Card className="glass-card shadow-xs transition-shadow hover:shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-success)]/10 text-[var(--color-success)]">
                <Activity className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-xs text-[var(--color-text-muted)] uppercase tracking-wider"><Tx s="Active users" /></p>
                <p className="text-2xl font-bold tracking-tight text-[var(--color-text-primary)] tabular-nums">
                  {data.active_month} <span className="text-sm font-normal text-[var(--color-text-muted)]"><Tx s="month" /></span>
                  <span className="mx-1 text-[var(--color-text-muted)]">·</span>
                  {data.active_week} <span className="text-sm font-normal text-[var(--color-text-muted)]"><Tx s="week" /></span>
                  <span className="mx-1 text-[var(--color-text-muted)]">·</span>
                  {data.active_today} <span className="text-sm font-normal text-[var(--color-text-muted)]"><Tx s="day" /></span>
                </p>
              </div>
            </div>
          </Card>

          <Card className="glass-card shadow-xs transition-shadow hover:shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)]/10 text-[var(--color-primary)]">
                <TrendingUp className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-xs text-[var(--color-text-muted)] uppercase tracking-wider"><Tx s="Conversion" /></p>
                <p className="text-2xl font-bold tracking-tight text-[var(--color-text-primary)] tabular-nums">{data.conversion_rate}%</p>
                <p className="text-xs text-[var(--color-text-muted)]"><Tx s="Free → Paid" /></p>
              </div>
            </div>
          </Card>

          <Card className="glass-card shadow-xs transition-shadow hover:shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-warning)]/10 text-[var(--color-warning)]">
                <TrendingDown className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-xs text-[var(--color-text-muted)] uppercase tracking-wider"><Tx s="Churn" /></p>
                <p className="text-2xl font-bold tracking-tight text-[var(--color-text-primary)] tabular-nums">{data.churn_rate}%</p>
              </div>
            </div>
          </Card>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="glass-card shadow-xs">
          <h3 className="mb-4 text-sm font-medium text-[var(--color-text-muted)] uppercase tracking-wider text-balance">
            <Tx s="New Users (30d)" />
          </h3>
          <LineChart data={newUsersSeries} label="New Users over last 30 days" />
        </Card>

        <Card className="glass-card shadow-xs">
          <h3 className="mb-4 text-sm font-medium text-[var(--color-text-muted)] uppercase tracking-wider text-balance">
            <Tx s="Revenue (30d)" />
          </h3>
          <BarChart data={revenueSeries} color="var(--color-success)" label="Revenue over last 30 days" />
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="glass-card shadow-xs">
          <h3 className="mb-4 text-sm font-medium text-[var(--color-text-muted)] uppercase tracking-wider text-balance">
            <Tx s="Plan Distribution" />
          </h3>
          <div className="space-y-3">
            {data.plan_distribution.map((p) => {
              const pct = Math.round((p.count / maxPlan) * 100)
              return (
                <div key={p.plan} className="flex items-center gap-3">
                  <span className="w-20 text-sm capitalize text-[var(--color-text-secondary)]"><Tx s={p.plan === 'free' ? 'Free' : p.plan === 'pro' ? 'Pro' : p.plan} /></span>
                  <div
                    className="h-2.5 flex-1 overflow-hidden rounded-full bg-[var(--color-surface-secondary)]"
                    role="progressbar"
                    aria-valuenow={p.count}
                    aria-valuemin={0}
                    aria-valuemax={maxPlan}
                    aria-label={`${p.plan} plan: ${p.count}`}
                  >
                    <div
                      className="h-full rounded-full bg-[var(--color-primary)] transition-[width] duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-10 text-right text-sm text-[var(--color-text-secondary)] tabular-nums">{p.count}</span>
                </div>
              )
            })}
          </div>
        </Card>

        <Card className="glass-card shadow-xs">
          <h3 className="mb-4 text-sm font-medium text-[var(--color-text-muted)] uppercase tracking-wider text-balance">
            <Tx s="Top Users by Workspaces" />
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-start" aria-label="Top users by workspaces">
              <thead>
                <tr className="border-b border-[var(--color-border)]">
                  <th scope="col" className="px-3 py-2 text-start text-xs font-medium uppercase tracking-wider text-[var(--color-text-muted)]"><Tx s="User" /></th>
                  <th scope="col" className="px-3 py-2 text-start text-xs font-medium uppercase tracking-wider text-[var(--color-text-muted)]"><Tx s="Plan" /></th>
                  <th scope="col" className="px-3 py-2 text-end text-xs font-medium uppercase tracking-wider text-[var(--color-text-muted)]"><Tx s="Workspaces" /></th>
                </tr>
              </thead>
              <tbody>
                {data.top_users.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="px-3 py-6 text-center text-sm text-[var(--color-text-muted)]"><Tx s="No data" /></td>
                  </tr>
                ) : (
                  data.top_users.map((u) => (
                    <tr key={u.user_id} className="border-b border-[var(--color-border)] hover:bg-[var(--color-surface-secondary)] transition-colors">
                      <td className="px-3 py-3 text-sm text-[var(--color-text-primary)]">
                        <span className="font-medium">{u.display_name || u.email.split('@')[0]}</span>
                        <span className="block text-xs text-[var(--color-text-muted)]">{u.email}</span>
                      </td>
                      <td className="px-3 py-3 text-sm capitalize text-[var(--color-text-secondary)]"><Tx s={u.plan === 'free' ? 'Free' : u.plan === 'pro' ? 'Pro' : u.plan} /></td>
                      <td className="px-3 py-3 text-end text-sm text-[var(--color-text-secondary)] tabular-nums">{u.workspaces}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      <Card className="glass-card shadow-xs">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)]/10 text-[var(--color-primary)]">
            <CreditCard className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-[var(--color-text-muted)] uppercase tracking-wider"><Tx s="Total Revenue" /></p>
            <p className="text-2xl font-bold tracking-tight text-[var(--color-text-primary)] tabular-nums">{formatCurrency(data.total_revenue)} <Tx s="EGP" /></p>
          </div>
        </div>
      </Card>
    </div>
  )
}
