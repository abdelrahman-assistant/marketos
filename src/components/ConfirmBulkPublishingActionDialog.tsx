'use client'

import { useState } from 'react'
import { AlertTriangle } from 'lucide-react'
import { Button } from '@/components/ui/Button'

interface ConfirmBulkPublishingActionDialogProps {
  open: boolean
  onClose: () => void
  onConfirm: () => void
  action: 'retry' | 'cancel'
  count: number
  loading?: boolean
}

export function ConfirmBulkPublishingActionDialog({
  open, onClose, onConfirm, action, count, loading,
}: ConfirmBulkPublishingActionDialogProps) {
  const [confirmed, setConfirmed] = useState(false)

  if (!open) return null

  const actionLabel = action === 'retry' ? 'Retry' : 'Cancel'

  return (
    <>
      <div className="fixed inset-0 z-50 bg-black/30" onClick={onClose} aria-hidden />
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div
          className="w-full max-w-sm bg-[var(--color-surface)] rounded-[var(--radius-lg)] shadow-[var(--shadow-lg)]"
          role="dialog"
          aria-modal="true"
          aria-label={`Bulk ${actionLabel}`}
        >
          <div className="flex items-center gap-2 px-6 pt-5 pb-3">
            <AlertTriangle className={`h-5 w-5 ${action === 'cancel' ? 'text-[var(--color-danger)]' : 'text-[var(--color-warning)]'}`} />
            <h2 className="text-base font-semibold text-[var(--color-text-primary)]">
              {actionLabel} {count} item{count > 1 ? 's' : ''}?
            </h2>
          </div>
          <p className="px-6 pb-3 text-sm text-[var(--color-text-secondary)]">
            {action === 'retry'
              ? `This will re-queue ${count} item${count > 1 ? 's' : ''} for publishing.`
              : `This will cancel publishing for ${count} item${count > 1 ? 's' : ''}. This cannot be undone.`}
          </p>
          <div className="px-6 pb-5">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(e) => setConfirmed(e.target.checked)}
                className="rounded border-[var(--color-border)] text-[var(--color-primary)] focus:ring-[var(--color-primary)]"
              />
              <span className="text-sm text-[var(--color-text-secondary)]">I understand</span>
            </label>
          </div>
          <div className="flex items-center justify-end gap-3 px-6 pb-5">
            <Button variant="ghost" onClick={onClose} disabled={loading}>
              Cancel
            </Button>
            <Button
              variant={action === 'cancel' ? 'danger' : 'primary'}
              onClick={onConfirm}
              loading={loading}
              disabled={!confirmed}
            >
              {actionLabel} {count > 0 ? `(${count})` : ''}
            </Button>
          </div>
        </div>
      </div>
    </>
  )
}
