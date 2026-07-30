'use client'

import { Search, ArrowUpDown, AlertCircle, Eye } from 'lucide-react'
import { Skeleton } from '@/components/ui/Skeleton'
import { EmptyState } from '@/components/ui/EmptyState'
import { Button } from '@/components/ui/Button'
import type { WebhookLog } from '@/types/admin-webhooks'

const directionStyles: Record<string, string> = {
  incoming: 'bg-green-100 text-green-700',
  outgoing: 'bg-blue-100 text-blue-700',
}

const statusStyles: Record<string, string> = {
  success: 'bg-green-100 text-green-700',
  failed: 'bg-red-100 text-red-700',
  pending: 'bg-yellow-100 text-yellow-700',
}

function Badge({ text, style }: { text: string; style?: string }) {
  return (
    <span className={`inline-flex text-xs font-medium px-2 py-0.5 rounded-full ${style || 'bg-gray-100 text-gray-500'}`}>
      {text}
    </span>
  )
}

function SortHeader({
  label, sortKey, currentSort, currentOrder, onSort,
}: {
  label: string; sortKey: string; currentSort: string; currentOrder: string; onSort: (key: string) => void
}) {
  const active = currentSort === sortKey
  return (
    <button
      onClick={() => onSort(sortKey)}
      className="inline-flex items-center gap-1 text-xs font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] transition-colors cursor-pointer whitespace-nowrap"
    >
      {label}
      <ArrowUpDown className={`h-3 w-3 transition-opacity ${active ? 'opacity-100' : 'opacity-40'}`} />
    </button>
  )
}

interface WebhookLogTableProps {
  data: WebhookLog[]
  total: number
  loading?: boolean
  error?: string | null
  onRetry?: () => void
  search?: string
  onSearchChange?: (v: string) => void
  sort: string
  order: string
  onSort: (key: string) => void
  page: number
  pageSize: number
  onPageChange: (p: number) => void
  onViewItem: (item: WebhookLog) => void
}

export function WebhookLogTable({
  data, total, loading, error, onRetry,
  sort, order, onSort,
  page, pageSize, onPageChange, onViewItem,
}: WebhookLogTableProps) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize))

  if (error) {
    return (
      <div className="rounded-[var(--radius-lg)] bg-[var(--color-surface)] shadow-[var(--shadow-sm)] p-6">
        <div className="flex items-center gap-2 text-sm text-[var(--color-danger)]">
          <AlertCircle className="h-4 w-4" />
          {error}
          {onRetry && <Button variant="ghost" onClick={onRetry}>Retry</Button>}
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="rounded-[var(--radius-lg)] bg-[var(--color-surface)] shadow-[var(--shadow-sm)] p-6 space-y-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    )
  }

  if (!data || data.length === 0) {
    return (
      <div className="rounded-[var(--radius-lg)] bg-[var(--color-surface)] shadow-[var(--shadow-sm)]">
        <EmptyState
          icon={Search}
          title="No webhook logs yet"
          description="Webhook events will appear here once Paymob or publishing integrations receive events"
        />
      </div>
    )
  }

  return (
    <div className="rounded-[var(--radius-lg)] bg-[var(--color-surface)] shadow-[var(--shadow-sm)]">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-[var(--color-border)]">
              <th className="px-6 py-3 text-left"><SortHeader label="Event Type" sortKey="event_type" currentSort={sort} currentOrder={order} onSort={onSort} /></th>
              <th className="px-6 py-3 text-left"><SortHeader label="Direction" sortKey="direction" currentSort={sort} currentOrder={order} onSort={onSort} /></th>
              <th className="px-6 py-3 text-left"><SortHeader label="Status" sortKey="status" currentSort={sort} currentOrder={order} onSort={onSort} /></th>
              <th className="px-6 py-3 text-left">Payload</th>
              <th className="px-6 py-3 text-left">Error</th>
              <th className="px-6 py-3 text-right"><SortHeader label="Date" sortKey="created_at" currentSort={sort} currentOrder={order} onSort={onSort} /></th>
              <th className="px-6 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {data.map((log) => (
              <tr key={log.id} className="border-b border-[var(--color-border)] last:border-0 hover:bg-[var(--color-surface-secondary)]/50 transition-colors">
                <td className="px-6 py-3">
                  <code className="text-xs text-[var(--color-text-primary)]">{log.event_type}</code>
                </td>
                <td className="px-6 py-3">
                  <Badge text={log.direction} style={directionStyles[log.direction]} />
                </td>
                <td className="px-6 py-3">
                  <Badge text={log.status || '-'} style={log.status ? statusStyles[log.status] : undefined} />
                </td>
                <td className="px-6 py-3 max-w-[200px]">
                  <code className="text-xs text-[var(--color-text-muted)] truncate block">
                    {JSON.stringify(log.payload).slice(0, 80)}...
                  </code>
                </td>
                <td className="px-6 py-3 max-w-[150px]">
                  {log.error_message ? (
                    <span className="text-xs text-[var(--color-danger)] truncate block" title={log.error_message}>{log.error_message}</span>
                  ) : (
                    <span className="text-xs text-[var(--color-text-muted)]">-</span>
                  )}
                </td>
                <td className="px-6 py-3 text-right">
                  <span className="text-sm text-[var(--color-text-muted)] whitespace-nowrap">
                    {new Date(log.created_at).toLocaleDateString()}
                  </span>
                </td>
                <td className="px-6 py-3 text-right">
                  <button
                    onClick={() => onViewItem(log)}
                    className="p-1.5 rounded-[var(--radius-sm)] text-[var(--color-text-muted)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)] transition-colors cursor-pointer"
                    title="View details"
                  >
                    <Eye className="h-4 w-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between px-6 py-4 border-t border-[var(--color-border)]">
          <p className="text-xs text-[var(--color-text-muted)]">Page {page} of {totalPages} ({total} total)</p>
          <div className="flex items-center gap-2">
            <button onClick={() => onPageChange(page - 1)} disabled={page <= 1}
              className="px-3 py-1.5 text-xs font-medium rounded-[var(--radius-md)] border border-[var(--color-border)] text-[var(--color-text-primary)] hover:bg-[var(--color-surface-secondary)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer">Previous</button>
            <button onClick={() => onPageChange(page + 1)} disabled={page >= totalPages}
              className="px-3 py-1.5 text-xs font-medium rounded-[var(--radius-md)] border border-[var(--color-border)] text-[var(--color-text-primary)] hover:bg-[var(--color-surface-secondary)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer">Next</button>
          </div>
        </div>
      )}
    </div>
  )
}
