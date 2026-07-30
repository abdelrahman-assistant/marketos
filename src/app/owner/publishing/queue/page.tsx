'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import {
  ListOrdered, Play, XCircle, AlertCircle, RefreshCw, Pause,
} from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Skeleton } from '@/components/ui/Skeleton'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/Toast'
import { PublishingQueueTable } from '@/components/PublishingQueueTable'
import { PublishingQueueBulkActionsBar } from '@/components/PublishingQueueBulkActionsBar'
import { PublishingQueueDetailDrawer } from '@/components/PublishingQueueDetailDrawer'
import { ConfirmBulkPublishingActionDialog } from '@/components/ConfirmBulkPublishingActionDialog'
import {
  getPublishingQueue,
  retryPublishing,
  retryBulkPublishing,
  cancelPublishing,
  cancelBulkPublishing,
} from '@/lib/actions/admin-publishing'
import type { PublishingQueueItem } from '@/types/admin-publishing'

const PAGE_SIZE = 20
const POLL_INTERVAL = 30000

function StatCard({ icon: Icon, label, value, color }: { icon: any; label: string; value: number; color: string }) {
  return (
    <Card>
      <div className="flex items-center gap-3">
        <div className={`flex items-center justify-center w-10 h-10 rounded-[var(--radius-md)] ${color}`}>
          <Icon className="h-5 w-5 text-white" />
        </div>
        <div>
          <p className="text-xs text-[var(--color-text-muted)]">{label}</p>
          <p className="text-xl font-bold text-[var(--color-text-primary)]">{value}</p>
        </div>
      </div>
    </Card>
  )
}

export default function OwnerPublishingQueuePage() {
  const [items, setItems] = useState<PublishingQueueItem[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('queued,publishing,failed')
  const [platformFilter, setPlatformFilter] = useState('')
  const [sort, setSort] = useState('attempted_at')
  const [order, setOrder] = useState('desc')
  const [page, setPage] = useState(1)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [detailItem, setDetailItem] = useState<PublishingQueueItem | null>(null)
  const [bulkAction, setBulkAction] = useState<'retry' | 'cancel' | null>(null)
  const [autoRefresh, setAutoRefresh] = useState(true)
  const [actionLoading, setActionLoading] = useState(false)
  const { toast } = useToast()
  const intervalRef = useRef<NodeJS.Timeout | null>(null)

  const fetchData = useCallback(async () => {
    try {
      const result = await getPublishingQueue({
        search: search || undefined,
        status: statusFilter,
        platform: platformFilter || undefined,
        sort,
        order,
        page,
        pageSize: PAGE_SIZE,
      })
      setItems(result.data)
      setTotal(result.total)
      setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load queue')
    } finally {
      setLoading(false)
    }
  }, [search, statusFilter, platformFilter, sort, order, page])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  useEffect(() => {
    if (autoRefresh) {
      intervalRef.current = setInterval(fetchData, POLL_INTERVAL)
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [autoRefresh, fetchData])

  const handleSort = (key: string) => {
    if (sort === key) setOrder(order === 'asc' ? 'desc' : 'asc')
    else { setSort(key); setOrder('desc') }
    setPage(1)
  }

  const handleRetryItem = async (id: string) => {
    try {
      await retryPublishing(id)
      toast('success', 'Item re-queued for publishing')
      fetchData()
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'Failed to retry')
    }
  }

  const handleCancelItem = async (id: string) => {
    try {
      await cancelPublishing(id)
      toast('success', 'Item canceled')
      fetchData()
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'Failed to cancel')
    }
  }

  const handleBulkRetry = async () => {
    setActionLoading(true)
    try {
      await retryBulkPublishing(Array.from(selectedIds))
      toast('success', `${selectedIds.size} item(s) re-queued`)
      setSelectedIds(new Set())
      setBulkAction(null)
      fetchData()
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'Failed to retry items')
    } finally {
      setActionLoading(false)
    }
  }

  const handleBulkCancel = async () => {
    setActionLoading(true)
    try {
      await cancelBulkPublishing(Array.from(selectedIds))
      toast('success', `${selectedIds.size} item(s) canceled`)
      setSelectedIds(new Set())
      setBulkAction(null)
      fetchData()
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'Failed to cancel items')
    } finally {
      setActionLoading(false)
    }
  }

  const queued = items.filter((i) => i.status === 'queued').length
  const publishing = items.filter((i) => i.status === 'publishing').length
  const failed = items.filter((i) => i.status === 'failed').length
  const canceled = items.filter((i) => i.status === 'canceled').length

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-bold text-[var(--color-text-primary)]">Publishing Queue</h1>
          <p className="text-sm text-[var(--color-text-muted)] mt-1">Monitor and manage queued content across all workspaces.</p>
        </div>
        <button
          onClick={() => setAutoRefresh(!autoRefresh)}
          className={`flex items-center gap-2 text-xs font-medium px-3 py-1.5 rounded-full border transition-colors cursor-pointer ${
            autoRefresh
              ? 'bg-[var(--color-primary)]/10 text-[var(--color-primary)] border-[var(--color-primary)]/20'
              : 'bg-[var(--color-surface)] text-[var(--color-text-muted)] border-[var(--color-border)]'
          }`}
        >
          {autoRefresh ? <RefreshCw className="h-3 w-3 animate-spin" /> : <Pause className="h-3 w-3" />}
          {autoRefresh ? 'Auto-refreshing' : 'Paused'}
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => <Card key={i}><Skeleton className="h-16 w-full" /></Card>)
        ) : (
          <>
            <StatCard icon={ListOrdered} label="Queued" value={queued} color="bg-blue-500" />
            <StatCard icon={Play} label="Publishing" value={publishing} color="bg-yellow-500" />
            <StatCard icon={AlertCircle} label="Failed" value={failed} color="bg-red-500" />
            <StatCard icon={XCircle} label="Canceled" value={canceled} color="bg-gray-500" />
          </>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <select
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}
          className="h-10 rounded-[var(--radius-md)] bg-[var(--color-surface)] border border-[var(--color-border)] px-3 text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] cursor-pointer"
        >
          <option value="queued,publishing,failed">All Statuses</option>
          <option value="queued">Queued</option>
          <option value="publishing">Publishing</option>
          <option value="failed">Failed</option>
          <option value="canceled">Canceled</option>
        </select>

        <select
          value={platformFilter}
          onChange={(e) => { setPlatformFilter(e.target.value); setPage(1) }}
          className="h-10 rounded-[var(--radius-md)] bg-[var(--color-surface)] border border-[var(--color-border)] px-3 text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] cursor-pointer"
        >
          <option value="">All Platforms</option>
          <option value="facebook">Facebook</option>
          <option value="instagram">Instagram</option>
          <option value="twitter">Twitter</option>
          <option value="linkedin">LinkedIn</option>
          <option value="tiktok">TikTok</option>
        </select>
      </div>

      {selectedIds.size > 0 && (
        <PublishingQueueBulkActionsBar
          selectedCount={selectedIds.size}
          onRetry={() => setBulkAction('retry')}
          onCancel={() => setBulkAction('cancel')}
          onClear={() => setSelectedIds(new Set())}
          loading={actionLoading}
        />
      )}

      <PublishingQueueTable
        data={items}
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
        selectedIds={selectedIds}
        onSelectIds={setSelectedIds}
        onRetryItem={handleRetryItem}
        onCancelItem={handleCancelItem}
        onViewItem={setDetailItem}
      />

      <PublishingQueueDetailDrawer
        open={detailItem !== null}
        onClose={() => setDetailItem(null)}
        item={detailItem}
        onRetry={handleRetryItem}
        onCancel={handleCancelItem}
      />

      <ConfirmBulkPublishingActionDialog
        open={bulkAction !== null}
        onClose={() => setBulkAction(null)}
        onConfirm={bulkAction === 'retry' ? handleBulkRetry : handleBulkCancel}
        action={bulkAction || 'retry'}
        count={selectedIds.size}
        loading={actionLoading}
      />
    </div>
  )
}
