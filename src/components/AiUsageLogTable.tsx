'use client'

import { AlertCircle, ArrowUpDown, Search } from 'lucide-react'
import { Skeleton } from '@/components/ui/Skeleton'
import { EmptyState } from '@/components/ui/EmptyState'
import { Button } from '@/components/ui/Button'
import type { AiUsageLog } from '@/types/admin-ai-usage'

interface AiUsageLogTableProps {
  logs: AiUsageLog[]
  total: number
  loading?: boolean
  error?: string | null
  onRetry?: () => void
  search: string
  onSearchChange: (v: string) => void
  sort: string
  order: string
  onSort: (key: string) => void
  page: number
  pageSize: number
  onPageChange: (p: number) => void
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
      className="inline-flex items-center gap-1 text-xs font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] transition-colors cursor-pointer"
      aria-label={`Sort by ${label}`}
    >
      {label}
      <ArrowUpDown className={`h-3 w-3 transition-opacity ${active ? 'opacity-100' : 'opacity-40'}`} />
    </button>
  )
}

export function AiUsageLogTable({
  logs, total, loading, error, onRetry,
  search, onSearchChange, sort, order, onSort,
  page, pageSize, onPageChange,
}: AiUsageLogTableProps) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize))

  if (error) {
    return (
      <div className="rounded-[var(--radius-lg)] bg-[var(--color-surface)] shadow-[var(--shadow-sm)] p-6">
        <div className="flex items-center gap-2 text-sm text-[var(--color-danger)]">
          <AlertCircle className="h-4 w-4" />
          {error}
          {onRetry && (
            <Button variant="ghost" onClick={onRetry}>Retry</Button>
          )}
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="rounded-[var(--radius-lg)] bg-[var(--color-surface)] shadow-[var(--shadow-sm)]">
        <div className="p-6 pb-0">
          <Skeleton className="h-10 w-full mb-4" />
        </div>
        <div className="p-6 space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      </div>
    )
  }

  if (!logs || logs.length === 0) {
    return (
      <div className="rounded-[var(--radius-lg)] bg-[var(--color-surface)] shadow-[var(--shadow-sm)]">
        <div className="p-6 pb-0">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--color-text-muted)]" />
            <input
              type="text"
              placeholder="Search by user or workspace..."
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              className="w-full h-10 rounded-[var(--radius-md)] bg-[var(--color-surface-secondary)] border border-[var(--color-border)] pl-9 pr-4 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
            />
          </div>
        </div>
        <EmptyState
          icon={Search}
          title="No usage logs found"
          description={search ? 'Try a different search term' : 'AI usage data will appear once users start generating content'}
        />
      </div>
    )
  }

  return (
    <div className="rounded-[var(--radius-lg)] bg-[var(--color-surface)] shadow-[var(--shadow-sm)]">
      <div className="p-6 pb-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--color-text-muted)]" />
          <input
            type="text"
            placeholder="Search by user or workspace..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full h-10 rounded-[var(--radius-md)] bg-[var(--color-surface-secondary)] border border-[var(--color-border)] pl-9 pr-4 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
          />
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-t border-b border-[var(--color-border)]">
              <th className="px-6 py-3 text-left">
                <SortHeader label="User" sortKey="user_email" currentSort={sort} currentOrder={order} onSort={onSort} />
              </th>
              <th className="px-6 py-3 text-left">
                <SortHeader label="Workspace" sortKey="workspace_name" currentSort={sort} currentOrder={order} onSort={onSort} />
              </th>
              <th className="px-6 py-3 text-left">
                <SortHeader label="Model" sortKey="model" currentSort={sort} currentOrder={order} onSort={onSort} />
              </th>
              <th className="px-6 py-3 text-right">
                <SortHeader label="Generations" sortKey="generations" currentSort={sort} currentOrder={order} onSort={onSort} />
              </th>
              <th className="px-6 py-3 text-right">
                <SortHeader label="Date" sortKey="created_at" currentSort={sort} currentOrder={order} onSort={onSort} />
              </th>
            </tr>
          </thead>
          <tbody>
            {logs.map((log) => (
              <tr key={log.id} className="border-b border-[var(--color-border)] last:border-0 hover:bg-[var(--color-surface-secondary)]/50 transition-colors">
                <td className="px-6 py-3">
                  <span className="text-sm text-[var(--color-text-primary)]">{log.user_email}</span>
                </td>
                <td className="px-6 py-3">
                  <span className="text-sm text-[var(--color-text-primary)]">{log.workspace_name}</span>
                </td>
                <td className="px-6 py-3">
                  <span className="inline-flex text-xs font-medium px-2 py-0.5 rounded-full bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)]">
                    {log.model || 'N/A'}
                  </span>
                </td>
                <td className="px-6 py-3 text-right">
                  <span className="text-sm font-medium text-[var(--color-text-primary)]">{log.generations}</span>
                </td>
                <td className="px-6 py-3 text-right">
                  <span className="text-sm text-[var(--color-text-muted)]">{new Date(log.created_at).toLocaleDateString()}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between px-6 py-4 border-t border-[var(--color-border)]">
          <p className="text-xs text-[var(--color-text-muted)]">
            Page {page} of {totalPages} ({total} total)
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => onPageChange(page - 1)}
              disabled={page <= 1}
              className="px-3 py-1.5 text-xs font-medium rounded-[var(--radius-md)] border border-[var(--color-border)] text-[var(--color-text-primary)] hover:bg-[var(--color-surface-secondary)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              Previous
            </button>
            <button
              onClick={() => onPageChange(page + 1)}
              disabled={page >= totalPages}
              className="px-3 py-1.5 text-xs font-medium rounded-[var(--radius-md)] border border-[var(--color-border)] text-[var(--color-text-primary)] hover:bg-[var(--color-surface-secondary)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
