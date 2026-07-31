import {
  Users, Building2, DollarSign, CreditCard, FileText, Send,
  HeartPulse, Cpu, AlertCircle, BarChart3, Activity, RefreshCw,
  Search, Bell, Calendar,
} from 'lucide-react'
import Link from 'next/link'
import { createAdminClient } from '@/lib/supabase/server'
import { getAdminOverview } from '@/lib/actions/admin'
import { getSystemHealth } from '@/lib/actions/system-health'
import { getSubscriptionStats } from '@/lib/actions/admin-subscriptions'

import {
  GlassCard, KpiCard, ActivityCard, HealthStatusList,
  QuickActionCard, ActionCenterCard, InsightCard,
} from '@/components/dashboard'

function formatNum(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`
  return n.toLocaleString()
}

function sectionTitle(icon: React.ComponentType<{ className?: string }>, label: string) {
  const Icon = icon
  return (
    <div className="flex items-center gap-2.5 mb-5">
      <div className="rounded-lg p-1.5 bg-[var(--color-primary)]/10">
        <Icon className="h-4 w-4 text-[var(--color-primary)]" />
      </div>
      <h2 className="text-sm font-semibold text-[var(--color-text-primary)]">{label}</h2>
    </div>
  )
}

function getDateRange() {
  const now = new Date()
  const today = now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
  return today
}

export default async function OwnerOverviewPage() {
  const supabase = createAdminClient()

  let overview: Awaited<ReturnType<typeof getAdminOverview>> | null = null
  let health: Awaited<ReturnType<typeof getSystemHealth>> = []
  let subStats: Awaited<ReturnType<typeof getSubscriptionStats>> = { total: 0, active: 0, trial: 0, canceled: 0, expired: 0 }
  let recentLogs: { action: string; target_type: string; target_id: string | null; created_at: string }[] = []
  let publishCounts: { status: string }[] = []
  let plans: { name: string; price: number; activeSubscriptions: number }[] = []
  let workspaces: { name: string; plan: string }[] = []
  let planSubCounts: { plan_name: string; count: number }[] = []
  let workspacePlans: { name: string; plan: string }[] = []

  let error: string | null = null

  try {
    const [ov, he, ss, rl, pc, pl, ws, subCounts, wsPlans] = await Promise.all([
      getAdminOverview(),
      getSystemHealth(),
      getSubscriptionStats(),
      supabase
        .from('admin_audit_logs')
        .select('action, target_type, target_id, created_at, metadata')
        .order('created_at', { ascending: false })
        .limit(8),
      supabase
        .from('publish_logs')
        .select('status')
        .gte('attempted_at', new Date(new Date().setHours(0, 0, 0, 0)).toISOString()),
      supabase
        .from('plans')
        .select('name, price'),
      supabase
        .from('workspaces')
        .select('name')
        .is('deleted_at', null)
        .order('created_at', { ascending: false })
        .limit(5),
      supabase
        .from('subscriptions')
        .select('plan_id, plans!inner(name)')
        .eq('status', 'active')
        .is('deleted_at', null),
      supabase
        .from('workspaces')
        .select('name, subscriptions!left(plan_id, plans!inner(name))')
        .is('deleted_at', null)
        .order('created_at', { ascending: false })
        .limit(5),
    ])
    overview = ov
    health = he
    subStats = ss
    recentLogs = (rl.data || []) as { action: string; target_type: string; target_id: string | null; created_at: string }[]
    publishCounts = (pc.data || []) as { status: string }[]
    planSubCounts = ((subCounts.data || []) as any[]).reduce((acc: { plan_name: string; count: number }[], s: any) => {
      const name = s.plans?.name || 'Unknown'
      const existing = acc.find((a) => a.plan_name === name)
      if (existing) existing.count++
      else acc.push({ plan_name: name, count: 1 })
      return acc
    }, [] as { plan_name: string; count: number }[])
    workspacePlans = ((wsPlans.data || []) as any[]).map((w: any) => ({
      name: w.name,
      plan: w.subscriptions?.plans?.name || 'Free',
    }))
    plans = ((pl.data || []) as { name: string; price: number }[]).map((p) => {
      const subEntry = planSubCounts.find((s) => s.plan_name === p.name)
      return { name: p.name, price: p.price, activeSubscriptions: subEntry?.count || 0 }
    })
    workspaces = workspacePlans
  } catch (e) {
    error = e instanceof Error ? e.message : 'Failed to load overview data'
  }

  if (error) {
    return (
      <div>
        <div className="flex items-center gap-2 p-4 rounded-[var(--radius-md)] bg-[var(--color-danger)]/10 text-sm text-[var(--color-danger)]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      </div>
    )
  }

  const todayStatus = { published: 0, failed: 0, queued: 0, publishing: 0 }
  for (const log of publishCounts) {
    if (log.status === 'published') todayStatus.published++
    else if (log.status === 'failed') todayStatus.failed++
    else if (log.status === 'queued') todayStatus.queued++
    else if (log.status === 'publishing') todayStatus.publishing++
  }
  const todayTotal = todayStatus.published + todayStatus.failed
  const successRate = todayTotal > 0 ? Math.round((todayStatus.published / todayTotal) * 100) : null

  const healthyChecks = health.filter((c) => c.status === 'healthy').length
  const degradedChecks = health.filter((c) => c.status === 'degraded').length
  const downChecks = health.filter((c) => c.status === 'down').length
  const healthScore = health.length > 0 ? Math.round((healthyChecks / health.length) * 100) : 100

  const kpiDelta = (_current: number): null => null

  const actionItems = [
    { label: 'Failed publishes today', count: todayStatus.failed, href: '/owner/publishing/history', severity: 'error' as const },
    { label: 'Expiring trials', count: subStats.trial, href: '/owner/subscriptions', severity: 'warning' as const },
    { label: 'Open support tickets', count: null, href: '/owner/support', severity: 'info' as const },
    { label: 'System warnings', count: degradedChecks + downChecks, href: '/owner/system-health', severity: degradedChecks > 0 ? 'warning' as const : 'info' as const },
  ]

  const insights = []
  const totalPlans = plans.length
  const topPlan = plans.reduce((best, p) => ((p.activeSubscriptions ?? 0) > (best.activeSubscriptions ?? 0) ? p : best), plans[0] || { name: '', price: 0, activeSubscriptions: 0 })
  if (overview!.monthlyRevenue > 0) {
    insights.push({
      label: 'Revenue stable',
      value: `${formatNum(overview!.monthlyRevenue)} EGP MRR across ${subStats.active} active subscriptions`,
      trend: 'stable' as const,
    })
  }
  if (subStats.active > 0 && totalPlans > 0) {
    insights.push({
      label: `${topPlan.name} is the top plan`,
      value: `${topPlan.activeSubscriptions ?? 0} active subscribers`,
      trend: 'up' as const,
    })
  }
  if (todayStatus.failed > 0) {
    insights.push({
      label: 'Publishing failures detected',
      value: `${todayStatus.failed} publish${todayStatus.failed > 1 ? 'es' : ''} failed today`,
      trend: 'down' as const,
      detail: 'Check the publishing queue for details',
    })
  }
  if (overview!.totalUsers > 0) {
    insights.push({
      label: `${formatNum(overview!.totalUsers)} total users`,
      value: `${formatNum(overview!.activeWorkspaces)} active workspaces — ${overview!.totalContentPublished} content pieces published`,
      trend: 'up' as const,
    })
  }

  const topWorkspaces = workspaces.slice(0, 5)

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--color-text-primary)] tracking-tight">Mission Control</h1>
          <div className="flex items-center gap-3 mt-1.5">
            <div className="flex items-center gap-1.5 text-xs text-[var(--color-text-muted)]">
              <Calendar className="h-3.5 w-3.5" />
              {getDateRange()}
            </div>
            <span className="text-[var(--color-border)]">|</span>
            <div className="flex items-center gap-1.5 text-xs text-[var(--color-text-muted)]">
              <RefreshCw className="h-3 w-3" />
              Live
            </div>
          </div>
        </div>
        <div className="hidden sm:flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--color-text-muted)]" />
            <input
              placeholder="Search..."
              className="w-48 h-9 pl-9 pr-3 text-xs bg-[var(--color-surface-secondary)] border border-[var(--color-border)] rounded-xl text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
            />
          </div>
          <button className="p-2 rounded-xl text-[var(--color-text-muted)] hover:bg-[var(--color-surface-secondary)] transition-colors cursor-pointer" aria-label="Notifications">
            <Bell className="h-4 w-4" />
          </button>
          <div className="h-8 w-8 rounded-xl bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-primary)]/70 flex items-center justify-center text-white text-xs font-bold">
            A
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <KpiCard
          label="Total Users"
          value={formatNum(overview!.totalUsers)}
          icon={Users}
          color="var(--color-info)"
          href="/owner/users"
          delta={kpiDelta(overview!.totalUsers)}
        />
        <KpiCard
          label="Active Workspaces"
          value={formatNum(overview!.activeWorkspaces)}
          icon={Building2}
          color="var(--color-primary)"
          href="/owner/workspaces"
          delta={kpiDelta(overview!.activeWorkspaces)}
        />
        <KpiCard
          label="MRR"
          value={`${formatNum(overview!.monthlyRevenue)}`}
          icon={DollarSign}
          color="var(--color-warning)"
          href="/owner/payments"
          subValue="EGP"
          delta={kpiDelta(overview!.monthlyRevenue)}
        />
        <KpiCard
          label="Active Subs"
          value={String(subStats.active)}
          icon={CreditCard}
          color="var(--color-success)"
          href="/owner/subscriptions"
          subValue={`/ ${subStats.total}`}
        />
        <KpiCard
          label="Published Today"
          value={String(todayStatus.published)}
          icon={Send}
          color={successRate !== null && successRate >= 80 ? 'var(--color-success)' : 'var(--color-text-muted)'}
          href="/owner/publishing"
          subValue={successRate !== null ? `${successRate}%` : ''}
        />
        <KpiCard
          label="Failed Jobs"
          value={String(todayStatus.failed)}
          icon={AlertCircle}
          color={todayStatus.failed > 0 ? 'var(--color-danger)' : 'var(--color-success)'}
          href="/owner/publishing/history"
        />
        <KpiCard
          label="Health Score"
          value={`${healthScore}%`}
          icon={HeartPulse}
          color={healthScore >= 80 ? 'var(--color-success)' : healthScore >= 50 ? 'var(--color-warning)' : 'var(--color-danger)'}
          href="/owner/system-health"
          subValue={`${healthyChecks}/${health.length}`}
        />
        <KpiCard
          label="Content Published"
          value={formatNum(overview!.totalContentPublished)}
          icon={FileText}
          color="var(--color-accent)"
          href="/owner/content"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8">
          <ActivityCard activities={recentLogs} href="/owner/audit-logs" />
        </div>
        <div className="lg:col-span-4">
          <ActionCenterCard items={actionItems} />
        </div>
      </div>

      <div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8">
            <GlassCard>
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-2.5">
                  <div className="rounded-lg p-1.5 bg-[var(--color-primary)]/10">
                    <Activity className="h-4 w-4 text-[var(--color-primary)]" />
                  </div>
                  <h2 className="text-sm font-semibold text-[var(--color-text-primary)]">Plan Distribution</h2>
                </div>
              </div>
              {plans.length > 0 ? (
                <div className="space-y-3">
                  {plans.map((plan) => {
                    const pct = subStats.total > 0 ? Math.round(((plan.activeSubscriptions ?? 0) / subStats.total) * 100) : 0
                    return (
                      <div key={plan.name}>
                        <div className="flex items-center justify-between text-sm mb-1.5">
                          <span className="text-[13px] font-medium text-[var(--color-text-primary)]">{plan.name}</span>
                          <span className="text-xs text-[var(--color-text-muted)]">{plan.activeSubscriptions ?? 0} ({pct}%)</span>
                        </div>
                        <div className="h-2 rounded-full bg-[var(--color-surface-secondary)] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[var(--color-primary)] to-[var(--color-primary)]/70 transition-all duration-500"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <p className="text-sm text-[var(--color-text-muted)] py-6 text-center">No plan data available</p>
              )}
            </GlassCard>
          </div>
          <div className="lg:col-span-4">
            <HealthStatusList checks={health} />
          </div>
        </div>
      </div>

      <div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <QuickActionCard
            href="/owner/users"
            icon={Users}
            label="Manage Users"
            description="View, edit, and manage platform users"
            count={formatNum(overview!.totalUsers)}
            countLabel="users"
            color="var(--color-info)"
          />
          <QuickActionCard
            href="/owner/workspaces"
            icon={Building2}
            label="Manage Workspaces"
            description="Monitor and configure workspaces"
            count={formatNum(overview!.activeWorkspaces)}
            countLabel="active"
            color="var(--color-primary)"
          />
          <QuickActionCard
            href="/owner/plans"
            icon={DollarSign}
            label="Manage Plans"
            description="Create and adjust pricing plans"
            count={totalPlans}
            countLabel="plans"
            color="var(--color-warning)"
          />
          <QuickActionCard
            href="/owner/publishing/queue"
            icon={Send}
            label="Publishing Queue"
            description="Review queued and failed publishes"
            count={todayStatus.queued + todayStatus.publishing}
            countLabel="pending"
            color="var(--color-accent)"
          />
        </div>
      </div>

      <div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <GlassCard>
              {sectionTitle(BarChart3, 'Top Workspaces')}
              {topWorkspaces.length > 0 ? (
                <div className="space-y-2">
                  {topWorkspaces.map((ws, i) => {
                    const planName = ws.plan
                    const barWidth = Math.max(10, 100 - (i * 15))
                    return (
                      <div key={i} className="flex items-center gap-3 px-2 py-1.5">
                        <span className="text-xs font-medium text-[var(--color-text-muted)] w-5">{i + 1}</span>
                        <div className="flex-1 min-w-0">
                          <p className="text-[13px] font-medium text-[var(--color-text-primary)] truncate">{ws.name}</p>
                          <p className="text-[11px] text-[var(--color-text-muted)]">{planName}</p>
                        </div>
                        <div className="w-24 h-1.5 rounded-full bg-[var(--color-surface-secondary)] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[var(--color-primary)] to-[var(--color-accent)]"
                            style={{ width: `${barWidth}%` }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <p className="text-sm text-[var(--color-text-muted)] py-6 text-center">No workspace data</p>
              )}
            </GlassCard>
          </div>
          <div className="lg:col-span-1">
            <InsightCard insights={insights} />
          </div>
        </div>
      </div>
    </div>
  )
}
