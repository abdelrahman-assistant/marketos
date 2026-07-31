'use client'

import { useState, useEffect, useCallback } from 'react'
import { Download, AlertCircle } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Skeleton } from '@/components/ui/Skeleton'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/Toast'
import { PublishingHistoryTable } from '@/components/PublishingHistoryTable'
import { PublishingHistoryDetailDrawer } from '@/components/PublishingHistoryDetailDrawer'
import { getPublishingHistory, exportPublishingHistory } from '@/lib/actions/admin-publishing'
import type { PublishingHistoryItem } from '@/types/admin-publishing'

const PAGE_SIZE = 20

export default function OwnerPublishingHistoryPage() {
  const [items, setItems] = useState<PublishingHistoryItem[]>([])
  const [total, setTotal] = useState(0)
  const [totalPublished, setTotalPublished] = useState(0)
  const [totalFailed, setTotalFailed] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [platformFilter, setPlatformFilter] = useState('')
  const [sort, setSort] = useState('attempted_at')
  const [order, setOrder] = useState('desc')
  const [page, setPage] = useState(1)
  const [detailItem, setDetailItem] = useState<PublishingHistoryItem | null>(null)
  const [exporting, setExporting] = useState(false)
  const { toast } = useToast()

  const fetchData = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const result = await getPublishingHistory({
        search: search || undefined,
        status: statusFilter === 'all' ? undefined : statusFilter,
        platform: platformFilter || undefined,
        sort,
        order,
        page,
        pageSize: PAGE_SIZE,
      })
      setItems(result.data)
      setTotal(result.total)
      setTotalPublished(result.totalPublished)
      setTotalFailed(result.totalFailed)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load history')
    } finally {
      setLoading(false)
    }
  }, [search, statusFilter, platformFilter, sort, order, page])

  useEffect(() => { fetchData() }, [fetchData])

  const handleSort = (key: string) => {
    if (sort === key) setOrder(order === 'asc' ? 'desc' : 'asc')
    else { setSort(key); setOrder('desc') }
    setPage(1)
  }

  const handleExport = async () => {
    setExporting(true)
    try {
      const csv = await exportPublishingHistory({
        search: search || undefined,
        status: statusFilter === 'all' ? undefined : statusFilter,
        platform: platformFilter || undefined,
      })
      const blob = new Blob([csv], { type: 'text/csv' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `publishing-history-${new Date().toISOString().slice(0, 10)}.csv`
      a.click()
      URL.revokeObjectURL(url)
      toast('success', 'CSV exported')
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'Failed to export')
    } finally {
      setExporting(false)
    }
  }

  const totalAttempts = totalPublished + totalFailed
  const successRate = totalAttempts > 0 ? Math.round((totalPublished / totalAttempts) * 100) : 0

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-bold text-[var(--color-text-primary)]">Publishing History</h1>
          <p className="text-sm text-[var(--color-text-muted)] mt-1">View all publishing attempts across the platform.</p>
        </div>
        <Button onClick={handleExport} loading={exporting}>
          <Download className="h-4 w-4" />
          Export CSV
        </Button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => <Card key={i}><Skeleton className="h-16 w-full" /></Card>)
        ) : (
          <>
            <Card>
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center w-10 h-10 rounded-[var(--radius-md)] bg-green-100">
                  <span className="text-lg font-bold text-green-700">{totalPublished}</span>
                </div>
                <div>
                  <p className="text-xs text-[var(--color-text-muted)]">Published</p>
                  <p className="text-xl font-bold text-[var(--color-text-primary)]">{totalPublished.toLocaleString()}</p>
                </div>
              </div>
            </Card>
            <Card>
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center w-10 h-10 rounded-[var(--radius-md)] bg-red-100">
                  <span className="text-lg font-bold text-red-700">{totalFailed}</span>
                </div>
                <div>
                  <p className="text-xs text-[var(--color-text-muted)]">Failed</p>
                  <p className="text-xl font-bold text-[var(--color-text-primary)]">{totalFailed.toLocaleString()}</p>
                </div>
              </div>
            </Card>
            <Card>
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center w-10 h-10 rounded-[var(--radius-md)] bg-blue-100">
                  <span className="text-lg font-bold text-blue-700">{successRate}%</span>
                </div>
                <div>
                  <p className="text-xs text-[var(--color-text-muted)]">Success Rate</p>
                  <p className="text-xl font-bold text-[var(--color-text-primary)]">{successRate}%</p>
                </div>
              </div>
            </Card>
            <Card>
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center w-10 h-10 rounded-[var(--radius-md)] bg-gray-100">
                  <span className="text-lg font-bold text-gray-700">{total}</span>
                </div>
                <div>
                  <p className="text-xs text-[var(--color-text-muted)]">Total Attempts</p>
                  <p className="text-xl font-bold text-[var(--color-text-primary)]">{total.toLocaleString()}</p>
                </div>
              </div>
            </Card>
          </>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <select
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}
          className="h-10 rounded-[var(--radius-md)] bg-[var(--color-surface)] border border-[var(--color-border)] px-3 text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] cursor-pointer"
        >
          <option value="all">All Statuses</option>
          <option value="published">Published</option>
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
        </select>
      </div>

      <PublishingHistoryTable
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
        onViewItem={setDetailItem}
      />

      <PublishingHistoryDetailDrawer
        open={detailItem !== null}
        onClose={() => setDetailItem(null)}
        item={detailItem}
      />
    </div>
  )
}
