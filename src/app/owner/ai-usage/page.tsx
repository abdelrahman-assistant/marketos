'use client'

import { useState, useEffect, useCallback } from 'react'
import {
  Brain, CalendarDays, CalendarRange, Activity, Users,
  Building2, Cpu, CheckCircle2, AlertCircle,
} from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Skeleton } from '@/components/ui/Skeleton'
import { OwnerPageHeader } from '../OwnerPageHeader'
import { AiUsageChart } from '@/components/AiUsageChart'
import { TopAiConsumersCard } from '@/components/TopAiConsumersCard'
import { AiUsageLogTable } from '@/components/AiUsageLogTable'
import {
  getAiUsageStats,
  getAiUsageByDate,
  getTopAiUsers,
  getTopAiWorkspaces,
  getAiUsageList,
  getDistinctAiModels,
} from '@/lib/actions/admin-ai-usage'
import type { AiUsageStats, AiUsageLog, TopConsumer, AiUsageByDate } from '@/types/admin-ai-usage'

const PAGE_SIZE = 20

function StatCard({
  icon: Icon, label, value, sub,
}: {
  icon: any; label: string; value: string | number; sub?: string
}) {
  return (
    <Card>
      <div className="flex items-center gap-3">
        <div className="flex items-center justify-center w-10 h-10 rounded-[var(--radius-md)] bg-[var(--color-primary)]/10">
          <Icon className="h-5 w-5 text-[var(--color-primary)]" />
        </div>
        <div>
          <p className="text-xs text-[var(--color-text-muted)]">{label}</p>
          <p className="text-xl font-bold text-[var(--color-text-primary)]">{value}</p>
          {sub && <p className="text-xs text-[var(--color-text-muted)]">{sub}</p>}
        </div>
      </div>
    </Card>
  )
}

export default function OwnerAiUsagePage() {
  const [stats, setStats] = useState<AiUsageStats | null>(null)
  const [dailyData, setDailyData] = useState<AiUsageByDate[]>([])
  const [weeklyData, setWeeklyData] = useState<AiUsageByDate[]>([])
  const [monthlyData, setMonthlyData] = useState<AiUsageByDate[]>([])
  const [topUsers, setTopUsers] = useState<TopConsumer[]>([])
  const [topWorkspaces, setTopWorkspaces] = useState<TopConsumer[]>([])
  const [logs, setLogs] = useState<AiUsageLog[]>([])
  const [total, setTotal] = useState(0)
  const [models, setModels] = useState<string[]>([])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [search, setSearch] = useState('')
  const [modelFilter, setModelFilter] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [sort, setSort] = useState('created_at')
  const [order, setOrder] = useState('desc')
  const [page, setPage] = useState(1)

  const fetchData = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [statsData, daily, weekly, monthly, users, workspaces, listData, modelList] = await Promise.all([
        getAiUsageStats(),
        getAiUsageByDate({ dateRange: 'daily' }),
        getAiUsageByDate({ dateRange: 'weekly' }),
        getAiUsageByDate({ dateRange: 'monthly' }),
        getTopAiUsers({ limit: 10 }),
        getTopAiWorkspaces({ limit: 10 }),
        getAiUsageList({
          search: search || undefined,
          model: modelFilter || undefined,
          date_from: dateFrom || undefined,
          date_to: dateTo || undefined,
          sort,
          order,
          page,
          pageSize: PAGE_SIZE,
        }),
        getDistinctAiModels(),
      ])
      setStats(statsData)
      setDailyData(daily)
      setWeeklyData(weekly)
      setMonthlyData(monthly)
      setTopUsers(users.map((u, i) => ({ ...u, rank: i + 1 })))
      setTopWorkspaces(workspaces.map((w, i) => ({ ...w, rank: i + 1 })))
      setLogs(listData.data)
      setTotal(listData.total)
      setModels(modelList)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load AI usage data')
    } finally {
      setLoading(false)
    }
  }, [search, modelFilter, dateFrom, dateTo, sort, order, page])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const handleSort = (key: string) => {
    if (sort === key) {
      setOrder(order === 'asc' ? 'desc' : 'asc')
    } else {
      setSort(key)
      setOrder('desc')
    }
    setPage(1)
  }

  return (
    <div className="space-y-6">
      <OwnerPageHeader title="AI Usage" description="Track AI generations across the platform." />

      {error && !loading && (
        <div className="flex items-center gap-2 p-4 rounded-[var(--radius-md)] bg-[var(--color-danger)]/10 text-sm text-[var(--color-danger)]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {/* Stats Row 1 */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {loading ? (
          <>
            {Array.from({ length: 4 }).map((_, i) => (
              <Card key={i}><Skeleton className="h-16 w-full" /></Card>
            ))}
          </>
        ) : (
          <>
            <StatCard icon={Brain} label="Total Generations" value={stats?.total_generations.toLocaleString() || 0} />
            <StatCard icon={CalendarDays} label="Today" value={stats?.today_generations.toLocaleString() || 0} />
            <StatCard icon={CalendarRange} label="This Month" value={stats?.month_generations.toLocaleString() || 0} />
            <StatCard icon={Activity} label="Active AI Users" value={stats?.active_ai_users || 0} sub="Last 30 days" />
          </>
        )}
      </div>

      {/* Stats Row 2 */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {loading ? (
          <>
            {Array.from({ length: 4 }).map((_, i) => (
              <Card key={i}><Skeleton className="h-16 w-full" /></Card>
            ))}
          </>
        ) : (
          <>
            <StatCard icon={Users} label="Avg per User" value={stats?.avg_per_user || 0} />
            <StatCard icon={Building2} label="Avg per Workspace" value={stats?.avg_per_workspace || 0} />
            <StatCard icon={Cpu} label="Most Used Model" value={stats?.most_used_model || 'N/A'} sub={`${stats?.most_used_model_count || 0} uses`} />
            <StatCard icon={CheckCircle2} label="Plan Compliance" value={`${stats?.compliance_percentage || 100}%`} sub="Workspaces under limit" />
          </>
        )}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <AiUsageChart data={dailyData} title="Daily Usage (Last 30 Days)" type="daily" loading={loading} />
        <AiUsageChart data={weeklyData} title="Weekly Usage (Last 12 Weeks)" type="weekly" loading={loading} />
        <AiUsageChart data={monthlyData} title="Monthly Usage (Last 12 Months)" type="monthly" loading={loading} />
      </div>

      {/* Top Consumers */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <TopAiConsumersCard title="Top Users by Generations" data={topUsers} loading={loading} />
        <TopAiConsumersCard title="Top Workspaces by Generations" data={topWorkspaces} loading={loading} />
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <select
          value={modelFilter}
          onChange={(e) => { setModelFilter(e.target.value); setPage(1) }}
          className="h-10 rounded-[var(--radius-md)] bg-[var(--color-surface)] border border-[var(--color-border)] px-3 text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] cursor-pointer"
        >
          <option value="">All Models</option>
          {models.map((m) => (
            <option key={m} value={m}>{m}</option>
          ))}
        </select>

        <input
          type="date"
          value={dateFrom}
          onChange={(e) => { setDateFrom(e.target.value); setPage(1) }}
          className="h-10 rounded-[var(--radius-md)] bg-[var(--color-surface)] border border-[var(--color-border)] px-3 text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
        />
        <span className="text-xs text-[var(--color-text-muted)]">to</span>
        <input
          type="date"
          value={dateTo}
          onChange={(e) => { setDateTo(e.target.value); setPage(1) }}
          className="h-10 rounded-[var(--radius-md)] bg-[var(--color-surface)] border border-[var(--color-border)] px-3 text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
        />
      </div>

      {/* Usage Logs Table */}
      <AiUsageLogTable
        logs={logs}
        total={total}
        loading={loading}
        error={error}
        onRetry={fetchData}
        search={search}
        onSearchChange={(v) => { setSearch(v); setPage(1) }}
        sort={sort}
        order={order}
        onSort={handleSort}
        page={page}
        pageSize={PAGE_SIZE}
        onPageChange={setPage}
      />
    </div>
  )
}
