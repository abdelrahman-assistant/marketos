'use client'

import { useState, useEffect } from 'react'
import { Drawer } from '@/components/ui/Drawer'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { useToast } from '@/components/ui/Toast'
import { updateFeatureFlag } from '@/lib/actions/admin-feature-flags'
import type { FeatureFlag } from '@/types/feature-flags'

interface EditFeatureFlagDrawerProps {
  open: boolean
  onClose: () => void
  flag: FeatureFlag | null
}

export function EditFeatureFlagDrawer({ open, onClose, flag }: EditFeatureFlagDrawerProps) {
  const [description, setDescription] = useState('')
  const [value, setValue] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { toast } = useToast()

  useEffect(() => {
    if (flag) {
      setDescription(flag.description || '')
      setValue(flag.value)
      setError(null)
    }
  }, [flag])

  const handleSubmit = async () => {
    if (!flag) return

    setSaving(true)
    setError(null)

    try {
      await updateFeatureFlag(flag.key, { value, description: description.trim() || undefined })
      toast('success', `Feature flag "${flag.key}" updated`)
      onClose()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to update flag')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Drawer open={open} onClose={onClose} title={`Edit: ${flag?.key || ''}`}>
      <div className="space-y-5">
        <div>
          <label className="text-sm font-medium text-[var(--color-text-secondary)]">Key</label>
          <p className="mt-1 text-sm text-[var(--color-text-primary)] font-mono">{flag?.key}</p>
        </div>
        <Input
          label="Description"
          placeholder="Describe what this flag controls"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          error={error || undefined}
        />
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-[var(--color-text-secondary)]">Enabled</span>
          <button
            onClick={() => setValue(!value)}
            className={`relative w-10 h-5 rounded-full transition-colors ${value ? 'bg-[var(--color-primary)]' : 'bg-[var(--color-border)]'}`}
          >
            <span className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${value ? 'translate-x-5' : ''}`} />
          </button>
        </div>
        <div className="flex items-center justify-end gap-3 pt-2">
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} loading={saving}>
            Save Changes
          </Button>
        </div>
      </div>
    </Drawer>
  )
}
