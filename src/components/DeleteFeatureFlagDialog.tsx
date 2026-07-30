'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/Toast'
import { deleteFeatureFlag } from '@/lib/actions/admin-feature-flags'

interface DeleteFeatureFlagDialogProps {
  open: boolean
  onClose: () => void
  flagKey: string | null
}

export function DeleteFeatureFlagDialog({ open, onClose, flagKey }: DeleteFeatureFlagDialogProps) {
  const [confirmed, setConfirmed] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const { toast } = useToast()

  if (!open || !flagKey) return null

  const handleDelete = async () => {
    setDeleting(true)
    try {
      await deleteFeatureFlag(flagKey)
      toast('success', `Feature flag "${flagKey}" deleted`)
      onClose()
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'Failed to delete flag')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <>
      <div className="fixed inset-0 z-50 bg-black/30" onClick={onClose} aria-hidden />
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div
          className="w-full max-w-sm bg-[var(--color-surface)] rounded-[var(--radius-lg)] shadow-[var(--shadow-lg)]"
          role="dialog"
          aria-modal="true"
          aria-label="Delete feature flag"
        >
          <div className="px-6 pt-5 pb-3">
            <h2 className="text-base font-semibold text-[var(--color-text-primary)]">
              Delete feature flag &apos;{flagKey}&apos;?
            </h2>
          </div>
          <p className="px-6 pb-3 text-sm text-[var(--color-text-secondary)]">
            This will remove the flag from the database. Some features may stop working if they depend on this flag.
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
            <Button variant="ghost" onClick={onClose} disabled={deleting}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleDelete} loading={deleting} disabled={!confirmed}>
              Delete Flag
            </Button>
          </div>
        </div>
      </div>
    </>
  )
}
