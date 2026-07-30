'use client'

import { Button } from '@/components/ui/Button'

interface PublishingQueueBulkActionsBarProps {
  selectedCount: number
  onRetry: () => void
  onCancel: () => void
  onClear: () => void
  loading?: boolean
}

export function PublishingQueueBulkActionsBar({
  selectedCount, onRetry, onCancel, onClear, loading,
}: PublishingQueueBulkActionsBarProps) {
  if (selectedCount === 0) return null

  return (
    <div className="flex items-center gap-3 px-6 py-3 bg-[var(--color-primary)]/5 border border-[var(--color-primary)]/20 rounded-[var(--radius-md)]">
      <span className="text-sm font-medium text-[var(--color-text-primary)]">
        {selectedCount} item{selectedCount > 1 ? 's' : ''} selected
      </span>
      <div className="flex items-center gap-2 ml-auto">
        <Button variant="secondary" onClick={onRetry} loading={loading} disabled={loading}>
          Retry Selected
        </Button>
        <Button variant="danger" onClick={onCancel} loading={loading} disabled={loading}>
          Cancel Selected
        </Button>
        <Button variant="ghost" onClick={onClear} disabled={loading}>
          Clear
        </Button>
      </div>
    </div>
  )
}
