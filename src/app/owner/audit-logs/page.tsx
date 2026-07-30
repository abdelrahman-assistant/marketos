'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import {
  ScrollText, Search, MoreHorizontal, Eye,
  AlertCircle, ChevronLeft, ChevronRight, ArrowUpDown, Download,
} from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Skeleton, SkeletonCard } from '@/components/ui/Skeleton'
import { EmptyState } from '@/components/ui/EmptyState'
import { OwnerPageHeader } from '../OwnerPageHeader'
import { Drawer } from '@/components/ui/Drawer'
import {
  getAuditLogsList,
  exportAuditLogs,
} from '@/lib/actions/admin-audit'
import type { AuditLog, AuditLogListParams } from '@/types/audit'

const PAGE_SIZE = 20

function SortHeader({
  label, sortKey, currentSort, currentOrder, onSort,
}: {
  label: string; sortKey: string; currentSort: string; currentOrder: string; onSort: (key: string) => void
}) {
  const active = currentSort === sortKey
  return (
    <button
      onClick={() => onSort(sortKey)}
      className="inline-flex items-center gap-1 text-xs font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] transition-colors cursor-pointer"
      aria-label={`Sort by ${label}${active ? ` (${currentOrder === 'asc' ? 'ascending' : 'descending'})` : ''}`}
    >
      {label}
      <ArrowUpDown className={`h-3 w-3 transition-opacity ${active ? 'opacity-100' : 'opacity-40'}`} />
    </button>
  )
}

function formatDate(dateStr: string | null) {
  if (!dateStr) return '—'
  const d = new Date(dateStr)
  const now = new Date()
  const diff = now.getTime() - d.getTime()
  const days = Math.floor(diff / 86400000)
  if (days === 0) return 'Today'
  if (days === 1) return 'Yesterday'
  if (days < 7) return `${days}d ago`
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
}

function AuditLogDetailDrawer({ log, onClose }: { log: AuditLog | null; onClose: () => void }) {
  return (
    <Drawer open={!!log} onClose={onClose} title="Audit Log Details" wide>
      {log && (
        <div className="space-y-4">
          <div>
            <p className="text-xs text-[var(--color-text-muted)] mb-1">Action</p>
            <p className="text-sm font-medium text-[var(--color-text-primary)]">{log.action}</p>
          </div>
          <div>
            <p className="text-xs text-[var(--color-text-muted)] mb-1">Admin ID</p>
            <p className="text-sm text-[var(--color-text-secondary)] font-mono">{log.admin_id}</p>
          </div>
          <div>
            <p className="text-xs text-[var(--color-text-muted)] mb-1">Target Type</p>
            <p className="text-sm text-[var(--color-text-primary)]">{log.target_type}</p>
          </div>
          <div>
            <p className="text-xs text-[var(--color-text-muted)] mb-1">Target ID</p>
            <p className="text-sm text-[var(--color-text-secondary)] font-mono">{log.target_id || '—'}</p>
          </div>
          <div>
            <p className="text-xs text-[var(--color-text-muted)] mb-1">Timestamp</p>
            <p className="text-sm text-[var(--color-text-secondary)]">{formatDate(log.created_at)}</p>
          </div>
          <div>
            <p className="text-xs text-[var(--color-text-muted)] mb-1">Metadata</p>
            <pre className="text-xs bg-[var(--color-surface-secondary)] rounded-[var(--radius-md)] p-3 overflow-x-auto text-[var(--color-text-secondary)]">
              {JSON.stringify(log.metadata, null, 2)}
            </pre>
          </div>
        </div>
      )}
    </Drawer>
  )
}

export default function OwnerAuditLogsPage() {
  const [loading, setLoading] = useState(true)
  const [logs, setLogs] = useState<AuditLog[]>([])
  const [total, setTotal] = useState(0)
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [actionFilter, setActionFilter] = useState('all')
  const [sort, setSort] = useState('created_at')
  const [order, setOrder] = useState('desc')
  const [page, setPage] = useState(1)
  const [error, setError] = useState<string | null>(null)
  const [detailLog, setDetailLog] = useState<AuditLog | null>(null)
  const [exporting, setExporting] = useState(false)
  const searchTimer = useRef<ReturnType<typeof setTimeout>>(undefined)

  const totalPages = Math.ceil(total / PAGE_SIZE)

  const fetchLogs = useCallback(async (params: AuditLogListParams) => {
    setLoading(true)
    setError(null)
    try {
      const result = await getAuditLogsList(params)
      setLogs(result.data)
      setTotal(result.total)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load audit logs')
      setLogs([])
      setTotal(0)
    } finally {
      setLoading(false)
    }
  }, [])

  const loadData = useCallback(() => {
    fetchLogs({
      search: debouncedSearch,
      action: actionFilter,
      sort,
      order,
      page,
      pageSize: PAGE_SIZE,
    })
  }, [debouncedSearch, actionFilter, sort, order, page, fetchLogs])

  useEffect(() => {
    loadData()
  }, [loadData])

  useEffect(() => {
    clearTimeout(searchTimer.current)
    searchTimer.current = setTimeout(() => {
      setDebouncedSearch(search)
      setPage(1)
    }, 300)
    return () => clearTimeout(searchTimer.current)
  }, [search])

  function handleSort(key: string) {
    if (sort === key) {
      setOrder(order === 'asc' ? 'desc' : 'asc')
    } else {
      setSort(key)
      setOrder('desc')
    }
    setPage(1)
  }

  function handleFilterChange() {
    setPage(1)
  }

  async function handleExport() {
    setExporting(true)
    try {
      const csv = await exportAuditLogs({
        action: actionFilter,
        date_from: undefined,
        date_to: undefined,
      })
      const blob = new Blob([csv], { type: 'text/csv' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'audit-logs.csv'
      a.click()
      URL.revokeObjectURL(url)
    } catch (e) {
      console.error('Export failed', e)
    } finally {
      setExporting(false)
    }
  }

  const stats = [
    { label: 'Total', value: total, color: 'var(--color-text-primary)' },
    { label: 'Today', value: logs.filter((l) => {
      const today = new Date().toDateString()
      return new Date(l.created_at).toDateString() === today
    }).length, color: 'var(--color-success)' },
    { label: 'This Week', value: logs.filter((l) => {
      const weekAgo = new Date()
      weekAgo.setDate(weekAgo.getDate() - 7)
      return new Date(l.created_at) >= weekAgo
    }).length, color: 'var(--color-primary)' },
    { label: 'Unique Admins', value: new Set(logs.map((l) => l.admin_id)).size, color: 'var(--color-accent)' },
  ]

  const actionOptions = [
    'all', 'create_plan', 'update_plan', 'archive_plan', 'restore_plan',
    'create_workspace', 'update_workspace', 'suspend_workspace', 'restore_workspace',
    'archive_workspace', 'restore_archived_workspace',
    'update_user', 'suspend_user', 'unsuspend_user', 'change_user_plan',
    'admin_change_plan', 'admin_cancel_subscription', 'admin_reactivate_subscription',
  ]

  return (
    <div>
      <div className="flex items-start justify-between mb-6">
        <OwnerPageHeader title="Audit Logs" description="Track administrative actions across the platform." />
        <Button variant="secondary" onClick={handleExport} loading={exporting}>
          <Download className="h-4 w-4" /> Export
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        {stats.map((s) => (
          <Card key={s.label}>
            <p className="text-xs text-[var(--color-text-muted)] mb-1">{s.label}</p>
            <p className="text-xl font-bold" style={{ color: s.color }}>{s.value}</p>
          </Card>
        ))}
      </div>

      {/* Search + Filters */}
      <Card className="mb-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--color-text-muted)]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search actions, target types..."
              className="w-full h-11 pl-9 pr-4 rounded-[var(--radius-md)] bg-[var(--color-surface-secondary)] border border-[var(--color-border)] text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
            />
          </div>
          <select
            value={actionFilter}
            onChange={(e) => { setActionFilter(e.target.value); handleFilterChange() }}
            className="h-11 px-3 rounded-[var(--radius-md)] bg-[var(--color-surface-secondary)] border border-[var(--color-border)] text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
          >
            <option value="all">All actions</option>
            {actionOptions.filter((a) => a !== 'all').map((a) => (
              <option key={a} value={a}>{a.replace(/_/g, ' ')}</option>
            ))}
          </select>
        </div>
      </Card>

      {/* Table */}
      {loading ? (
        <div className="space-y-3">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : error ? (
        <Card>
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <AlertCircle className="h-8 w-8 text-[var(--color-danger)] mb-3" />
            <p className="text-sm text-[var(--color-danger)] mb-4">{error}</p>
            <Button variant="secondary" onClick={loadData}>Retry</Button>
          </div>
        </Card>
      ) : logs.length === 0 ? (
        <Card>
          <EmptyState
            icon={ScrollText}
            title={debouncedSearch || actionFilter !== 'all' ? 'No matching audit logs' : 'No audit logs yet'}
            description={
              debouncedSearch || actionFilter !== 'all'
                ? 'Try adjusting your search or filters.'
                : 'Audit logs will appear here once admin actions are performed.'
            }
            actionLabel={debouncedSearch || actionFilter !== 'all' ? 'Clear filters' : undefined}
            onAction={() => { setSearch(''); setActionFilter('all'); setDebouncedSearch('') }}
          />
        </Card>
      ) : (
        <Card padding={false}>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--color-border)]">
                  <th className="text-left py-3 px-4"><SortHeader label="Action" sortKey="action" currentSort={sort} currentOrder={order} onSort={handleSort} /></th>
                  <th className="text-left py-3 px-4 hidden sm:table-cell"><SortHeader label="Admin" sortKey="admin_id" currentSort={sort} currentOrder={order} onSort={handleSort} /></th>
                  <th className="text-left py-3 px-4"><SortHeader label="Target Type" sortKey="target_type" currentSort={sort} currentOrder={order} onSort={handleSort} /></th>
                  <th className="text-left py-3 px-4 hidden md:table-cell"><span className="text-xs font-medium text-[var(--color-text-muted)]">Target ID</span></th>
                  <th className="text-left py-3 px-4"><SortHeader label="Date" sortKey="created_at" currentSort={sort} currentOrder={order} onSort={handleSort} /></th>
                  <th className="w-12 py-3 px-4" />
                </tr>
              </thead>
              <tbody>
                {logs.map((l) => (
                  <tr
                    key={l.id}
                    className="border-b border-[var(--color-border)] last:border-0 hover:bg-[var(--color-surface-secondary)]/50 transition-colors cursor-pointer"
                    onClick={() => setDetailLog(l)}
                  >
                    <td className="py-3 px-4">
                      <span className="text-xs font-medium bg-[var(--color-surface-secondary)] px-2 py-0.5 rounded-[var(--radius-sm)] text-[var(--color-text-primary)]">
                        {l.action.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs text-[var(--color-text-secondary)] font-mono hidden sm:table-cell">
                      {l.admin_id.slice(0, 8)}...
                    </td>
                    <td className="py-3 px-4 text-xs text-[var(--color-text-secondary)]">{l.target_type}</td>
                    <td className="py-3 px-4 text-xs text-[var(--color-text-muted)] font-mono hidden md:table-cell">
                      {l.target_id ? `${l.target_id.slice(0, 8)}...` : '—'}
                    </td>
                    <td className="py-3 px-4 text-xs text-[var(--color-text-muted)]">{formatDate(l.created_at)}</td>
                    <td className="py-3 px-4" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => setDetailLog(l)}
                        className="p-1.5 rounded-[var(--radius-sm)] text-[var(--color-text-muted)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)] transition-colors cursor-pointer"
                        aria-label="View details"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-[var(--color-border)]">
              <p className="text-xs text-[var(--color-text-muted)]">
                {total} log{total !== 1 ? 's' : ''}
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPage(Math.max(1, page - 1))}
                  disabled={page <= 1}
                  className="p-1.5 rounded-[var(--radius-sm)] text-[var(--color-text-muted)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="text-xs text-[var(--color-text-secondary)]">
                  {page} / {totalPages}
                </span>
                <button
                  onClick={() => setPage(Math.min(totalPages, page + 1))}
                  disabled={page >= totalPages}
                  className="p-1.5 rounded-[var(--radius-sm)] text-[var(--color-text-muted)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </Card>
      )}

      {/* Detail Drawer */}
      <AuditLogDetailDrawer log={detailLog} onClose={() => setDetailLog(null)} />
    </div>
  )
}
