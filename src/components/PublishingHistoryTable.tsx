'use client'

import { Search, ArrowUpDown, AlertCircle, ExternalLink, Eye } from 'lucide-react'
import { Skeleton } from '@/components/ui/Skeleton'
import { EmptyState } from '@/components/ui/EmptyState'
import { Button } from '@/components/ui/Button'
import type { PublishingHistoryItem } from '@/types/admin-publishing'

const statusStyles: Record<string, string> = {
  published: 'bg-green-100 text-green-700',
  failed: 'bg-red-100 text-red-700',
  canceled: 'bg-gray-100 text-gray-500',
}

function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`inline-flex text-xs font-medium px-2 py-0.5 rounded-full ${statusStyles[status] || 'bg-gray-100 text-gray-500'}`}>
      {status}
    </span>
  )
}

function PlatformBadge({ platform }: { platform: string }) {
  const colors: Record<string, string> = {
    facebook: 'bg-blue-100 text-blue-700',
    instagram: 'bg-pink-100 text-pink-700',
    twitter: 'bg-sky-100 text-sky-700',
    linkedin: 'bg-blue-100 text-blue-700',
  }
  return (
    <span className={`inline-flex text-xs font-medium px-2 py-0.5 rounded-full ${colors[platform] || 'bg-gray-100 text-gray-500'}`}>
      {platform}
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

function formatTimeTaken(seconds: number | null): string {
  if (!seconds) return '-'
  if (seconds < 60) return `${seconds}s`
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ${seconds % 60}s`
  return `${Math.floor(seconds / 3600)}h ${Math.floor((seconds % 3600) / 60)}m`
}

interface PublishingHistoryTableProps {
  data: PublishingHistoryItem[]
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
  onViewItem: (item: PublishingHistoryItem) => void
}

export function PublishingHistoryTable({
  data, total, loading, error, onRetry,
  search, onSearchChange, sort, order, onSort,
  page, pageSize, onPageChange, onViewItem,
}: PublishingHistoryTableProps) {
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
      <div className="rounded-[var(--radius-lg)] bg-[var(--color-surface)] shadow-[var(--shadow-sm)]">
        <div className="p-6 pb-0">
          <Skeleton className="h-10 w-full mb-4" />
        </div>
        <div className="p-6 space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full" />
          ))}
        </div>
      </div>
    )
  }

  if (!data || data.length === 0) {
    return (
      <div className="rounded-[var(--radius-lg)] bg-[var(--color-surface)] shadow-[var(--shadow-sm)]">
        <div className="p-6 pb-0">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--color-text-muted)]" />
            <input
              type="text"
              placeholder="Search by content title..."
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              className="w-full h-10 rounded-[var(--radius-md)] bg-[var(--color-surface-secondary)] border border-[var(--color-border)] pl-9 pr-4 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
            />
          </div>
        </div>
        <EmptyState
          icon={Search}
          title="No publishing history yet"
          description={search ? 'Try a different search term' : 'History will appear once content has been published or attempted'}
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
            placeholder="Search by content title..."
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
              <th className="px-6 py-3 text-left"><SortHeader label="Content" sortKey="content_title" currentSort={sort} currentOrder={order} onSort={onSort} /></th>
              <th className="px-6 py-3 text-left"><SortHeader label="Workspace" sortKey="workspace_name" currentSort={sort} currentOrder={order} onSort={onSort} /></th>
              <th className="px-6 py-3 text-left"><SortHeader label="Platform" sortKey="platform" currentSort={sort} currentOrder={order} onSort={onSort} /></th>
              <th className="px-6 py-3 text-left"><SortHeader label="Status" sortKey="status" currentSort={sort} currentOrder={order} onSort={onSort} /></th>
              <th className="px-6 py-3 text-right"><SortHeader label="Attempted" sortKey="attempted_at" currentSort={sort} currentOrder={order} onSort={onSort} /></th>
              <th className="px-6 py-3 text-right"><SortHeader label="Time Taken" sortKey="time_taken_seconds" currentSort={sort} currentOrder={order} onSort={onSort} /></th>
              <th className="px-6 py-3 text-left">Post URL</th>
              <th className="px-6 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {data.map((item) => (
              <tr key={item.id} className="border-b border-[var(--color-border)] last:border-0 hover:bg-[var(--color-surface-secondary)]/50 transition-colors">
                <td className="px-6 py-3 max-w-[200px]">
                  <p className="text-sm text-[var(--color-text-primary)] truncate" title={item.content_title}>{item.content_title}</p>
                </td>
                <td className="px-6 py-3">
                  <span className="text-sm text-[var(--color-text-secondary)]">{item.workspace_name}</span>
                </td>
                <td className="px-6 py-3">
                  <PlatformBadge platform={item.platform} />
                </td>
                <td className="px-6 py-3">
                  <StatusBadge status={item.status} />
                </td>
                <td className="px-6 py-3 text-right">
                  <span className="text-sm text-[var(--color-text-muted)] whitespace-nowrap">{new Date(item.attempted_at).toLocaleDateString()}</span>
                </td>
                <td className="px-6 py-3 text-right">
                  <span className="text-sm text-[var(--color-text-muted)]">{formatTimeTaken(item.time_taken_seconds)}</span>
                </td>
                <td className="px-6 py-3 max-w-[150px]">
                  {item.platform_post_url ? (
                    <a
                      href={item.platform_post_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-sm text-[var(--color-primary)] hover:underline"
                    >
                      View <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : (
                    <span className="text-xs text-[var(--color-text-muted)]">-</span>
                  )}
                </td>
                <td className="px-6 py-3 text-right">
                  <button
                    onClick={() => onViewItem(item)}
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
              className="px-3 py-1.5 text-xs font-medium rounded-[var(--radius-md)] border border-[var(--color-border)] text-[var(--color-text-primary)] hover:bg-[var(--color-surface-secondary)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >Previous</button>
            <button onClick={() => onPageChange(page + 1)} disabled={page >= totalPages}
              className="px-3 py-1.5 text-xs font-medium rounded-[var(--radius-md)] border border-[var(--color-border)] text-[var(--color-text-primary)] hover:bg-[var(--color-surface-secondary)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >Next</button>
          </div>
        </div>
      )}
    </div>
  )
}
