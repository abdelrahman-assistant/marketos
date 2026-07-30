'use client'

import { useState, useEffect, useCallback } from 'react'
import { Plus, Pencil, Trash2, AlertCircle, ToggleLeft } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Skeleton } from '@/components/ui/Skeleton'
import { EmptyState } from '@/components/ui/EmptyState'
import { useToast } from '@/components/ui/Toast'
import { AddFeatureFlagDrawer } from '@/components/AddFeatureFlagDrawer'
import { EditFeatureFlagDrawer } from '@/components/EditFeatureFlagDrawer'
import { DeleteFeatureFlagDialog } from '@/components/DeleteFeatureFlagDialog'
import { getAllFeatureFlags, updateFeatureFlag } from '@/lib/actions/admin-feature-flags'
import type { FeatureFlag } from '@/types/feature-flags'

export default function OwnerFeatureFlagsPage() {
  const [flags, setFlags] = useState<FeatureFlag[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toggling, setToggling] = useState<Set<string>>(new Set())
  const [showAddDrawer, setShowAddDrawer] = useState(false)
  const [editFlag, setEditFlag] = useState<FeatureFlag | null>(null)
  const [deleteKey, setDeleteKey] = useState<string | null>(null)
  const { toast } = useToast()

  const fetchFlags = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await getAllFeatureFlags()
      setFlags(data)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load feature flags')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchFlags()
  }, [fetchFlags])

  const handleToggle = async (flag: FeatureFlag) => {
    setToggling((prev) => new Set(prev).add(flag.key))
    try {
      await updateFeatureFlag(flag.key, { value: !flag.value })
      setFlags((prev) => prev.map((f) => f.key === flag.key ? { ...f, value: !f.value } : f))
      toast('success', `"${flag.key}" ${!flag.value ? 'enabled' : 'disabled'}`)
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'Failed to update flag')
    } finally {
      setToggling((prev) => {
        const next = new Set(prev)
        next.delete(flag.key)
        return next
      })
    }
  }

  if (error && !loading) {
    return (
      <div>
        <div className="flex items-start justify-between mb-6">
          <div>
            <h1 className="text-xl font-bold text-[var(--color-text-primary)]">Feature Flags</h1>
            <p className="text-sm text-[var(--color-text-muted)] mt-1">Toggle platform features on or off.</p>
          </div>
        </div>
        <div className="flex items-center gap-2 p-4 rounded-[var(--radius-md)] bg-[var(--color-danger)]/10 text-sm text-[var(--color-danger)]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
          <Button variant="ghost" onClick={fetchFlags}>Retry</Button>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-[var(--color-text-primary)]">Feature Flags</h1>
          <p className="text-sm text-[var(--color-text-muted)] mt-1">Toggle platform features on or off.</p>
        </div>
        <Button onClick={() => setShowAddDrawer(true)}>
          <Plus className="h-4 w-4" />
          Add New Flag
        </Button>
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}>
              <div className="flex items-center justify-between">
                <div className="space-y-2 flex-1">
                  <Skeleton className="h-5 w-40" />
                  <Skeleton className="h-4 w-64" />
                </div>
                <Skeleton className="h-5 w-10 rounded-full" />
              </div>
            </Card>
          ))}
        </div>
      ) : flags.length === 0 ? (
        <EmptyState
            icon={ToggleLeft}
            title="No feature flags found"
            description="Add your first feature flag to start controlling platform features."
            actionLabel="Add Your First Flag"
            onAction={() => setShowAddDrawer(true)}
          />
      ) : (
        <div className="space-y-3">
          {flags.map((flag) => (
            <Card key={flag.id}>
              <div className="flex items-center justify-between">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium text-[var(--color-text-primary)]">{flag.key}</p>
                    <span className={`inline-block w-2 h-2 rounded-full ${flag.value ? 'bg-[var(--color-success)]' : 'bg-[var(--color-text-muted)]'}`} />
                  </div>
                  {flag.description && (
                    <p className="text-xs text-[var(--color-text-muted)] mt-0.5">{flag.description}</p>
                  )}
                </div>
                <div className="flex items-center gap-2 ml-4">
                  <button
                    onClick={() => setEditFlag(flag)}
                    className="p-1.5 rounded-[var(--radius-sm)] text-[var(--color-text-muted)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)] transition-colors cursor-pointer"
                    aria-label={`Edit ${flag.key}`}
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => setDeleteKey(flag.key)}
                    className="p-1.5 rounded-[var(--radius-sm)] text-[var(--color-text-muted)] hover:bg-[var(--color-danger)]/10 hover:text-[var(--color-danger)] transition-colors cursor-pointer"
                    aria-label={`Delete ${flag.key}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleToggle(flag)}
                    disabled={toggling.has(flag.key)}
                    className={`relative w-10 h-5 rounded-full transition-colors cursor-pointer disabled:opacity-50 ${
                      flag.value ? 'bg-[var(--color-primary)]' : 'bg-[var(--color-border)]'
                    }`}
                    aria-label={`Toggle ${flag.key}`}
                  >
                    <span className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${
                      flag.value ? 'translate-x-5' : ''
                    }`} />
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <AddFeatureFlagDrawer
        open={showAddDrawer}
        onClose={() => setShowAddDrawer(false)}
        onCreated={fetchFlags}
      />
      <EditFeatureFlagDrawer
        open={editFlag !== null}
        onClose={() => setEditFlag(null)}
        flag={editFlag}
      />
      <DeleteFeatureFlagDialog
        open={deleteKey !== null}
        onClose={() => setDeleteKey(null)}
        flagKey={deleteKey}
      />
    </div>
  )
}
