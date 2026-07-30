'use client'

import { useState, useEffect, useCallback } from 'react'
import { Activity, AlertCircle } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Skeleton } from '@/components/ui/Skeleton'
import { WebhookLogTable } from '@/components/WebhookLogTable'
import { WebhookLogDetailDrawer } from '@/components/WebhookLogDetailDrawer'
import { getWebhookLogsList, getDistinctWebhookEventTypes } from '@/lib/actions/admin-webhooks'
import type { WebhookLog } from '@/types/admin-webhooks'

const PAGE_SIZE = 20

export default function OwnerWebhookLogsPage() {
  const [logs, setLogs] = useState<WebhookLog[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [eventTypeFilter, setEventTypeFilter] = useState('')
  const [directionFilter, setDirectionFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [eventTypes, setEventTypes] = useState<string[]>([])
  const [sort, setSort] = useState('created_at')
  const [order, setOrder] = useState('desc')
  const [page, setPage] = useState(1)
  const [detailLog, setDetailLog] = useState<WebhookLog | null>(null)

  const fetchData = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [listResult, types] = await Promise.all([
        getWebhookLogsList({
          event_type: eventTypeFilter || undefined,
          direction: directionFilter || undefined,
          status: statusFilter || undefined,
          sort,
          order,
          page,
          pageSize: PAGE_SIZE,
        }),
        getDistinctWebhookEventTypes(),
      ])
      setLogs(listResult.data)
      setTotal(listResult.total)
      setEventTypes(types)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load webhook logs')
    } finally {
      setLoading(false)
    }
  }, [eventTypeFilter, directionFilter, statusFilter, sort, order, page])

  useEffect(() => { fetchData() }, [fetchData])

  const handleSort = (key: string) => {
    if (sort === key) setOrder(order === 'asc' ? 'desc' : 'asc')
    else { setSort(key); setOrder('desc') }
    setPage(1)
  }

  const successCount = logs.filter((l) => l.status === 'success').length
  const failedCount = logs.filter((l) => l.status === 'failed').length
  const todayCount = logs.filter((l) => {
    const today = new Date()
    return new Date(l.created_at).toDateString() === today.toDateString()
  }).length

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-[var(--color-text-primary)]">Webhook Logs</h1>
        <p className="text-sm text-[var(--color-text-muted)] mt-1">Monitor incoming and outgoing webhook events.</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => <Card key={i}><Skeleton className="h-16 w-full" /></Card>)
        ) : (
          <>
            <Card>
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center w-10 h-10 rounded-[var(--radius-md)] bg-blue-100">
                  <Activity className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-xs text-[var(--color-text-muted)]">Total Events</p>
                  <p className="text-xl font-bold text-[var(--color-text-primary)]">{total}</p>
                </div>
              </div>
            </Card>
            <Card>
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center w-10 h-10 rounded-[var(--radius-md)] bg-green-100">
                  <span className="text-lg font-bold text-green-700">{successCount}</span>
                </div>
                <div>
                  <p className="text-xs text-[var(--color-text-muted)]">Success</p>
                  <p className="text-xl font-bold text-[var(--color-text-primary)]">{successCount}</p>
                </div>
              </div>
            </Card>
            <Card>
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center w-10 h-10 rounded-[var(--radius-md)] bg-red-100">
                  <span className="text-lg font-bold text-red-700">{failedCount}</span>
                </div>
                <div>
                  <p className="text-xs text-[var(--color-text-muted)]">Failed</p>
                  <p className="text-xl font-bold text-[var(--color-text-primary)]">{failedCount}</p>
                </div>
              </div>
            </Card>
            <Card>
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center w-10 h-10 rounded-[var(--radius-md)] bg-yellow-100">
                  <span className="text-lg font-bold text-yellow-700">{todayCount}</span>
                </div>
                <div>
                  <p className="text-xs text-[var(--color-text-muted)]">Today</p>
                  <p className="text-xl font-bold text-[var(--color-text-primary)]">{todayCount}</p>
                </div>
              </div>
            </Card>
          </>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <select
          value={eventTypeFilter}
          onChange={(e) => { setEventTypeFilter(e.target.value); setPage(1) }}
          className="h-10 rounded-[var(--radius-md)] bg-[var(--color-surface)] border border-[var(--color-border)] px-3 text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] cursor-pointer"
        >
          <option value="">All Event Types</option>
          {eventTypes.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>

        <select
          value={directionFilter}
          onChange={(e) => { setDirectionFilter(e.target.value); setPage(1) }}
          className="h-10 rounded-[var(--radius-md)] bg-[var(--color-surface)] border border-[var(--color-border)] px-3 text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] cursor-pointer"
        >
          <option value="">All Directions</option>
          <option value="incoming">Incoming</option>
          <option value="outgoing">Outgoing</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}
          className="h-10 rounded-[var(--radius-md)] bg-[var(--color-surface)] border border-[var(--color-border)] px-3 text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] cursor-pointer"
        >
          <option value="">All Statuses</option>
          <option value="success">Success</option>
          <option value="failed">Failed</option>
          <option value="pending">Pending</option>
        </select>
      </div>

      <WebhookLogTable
        data={logs}
        total={total}
        loading={loading}
        error={error}
        onRetry={fetchData}
        sort={sort}
        order={order}
        onSort={handleSort}
        page={page}
        pageSize={PAGE_SIZE}
        onPageChange={setPage}
        onViewItem={setDetailLog}
      />

      <WebhookLogDetailDrawer
        open={detailLog !== null}
        onClose={() => setDetailLog(null)}
        log={detailLog}
      />
    </div>
  )
}
