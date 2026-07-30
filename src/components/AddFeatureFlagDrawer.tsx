'use client'

import { useState } from 'react'
import { Drawer } from '@/components/ui/Drawer'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { useToast } from '@/components/ui/Toast'
import { createFeatureFlag } from '@/lib/actions/admin-feature-flags'

interface AddFeatureFlagDrawerProps {
  open: boolean
  onClose: () => void
  onCreated: () => void
}

export function AddFeatureFlagDrawer({ open, onClose, onCreated }: AddFeatureFlagDrawerProps) {
  const [key, setKey] = useState('')
  const [description, setDescription] = useState('')
  const [value, setValue] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { toast } = useToast()

  const handleSubmit = async () => {
    if (!key.trim()) {
      setError('Key is required')
      return
    }
    if (!/^[a-z_][a-z0-9_]*$/.test(key.trim())) {
      setError('Key must start with a letter or underscore and contain only lowercase letters, numbers, and underscores')
      return
    }

    setSaving(true)
    setError(null)

    try {
      await createFeatureFlag({ key: key.trim(), value, description: description.trim() || undefined })
      toast('success', `Feature flag "${key}" created`)
      onCreated()
      onClose()
      setKey('')
      setDescription('')
      setValue(false)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to create flag')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Drawer open={open} onClose={onClose} title="Add New Feature Flag">
      <div className="space-y-5">
        <Input
          label="Key"
          placeholder="e.g. new_feature"
          value={key}
          onChange={(e) => setKey(e.target.value)}
          error={error || undefined}
        />
        <Input
          label="Description"
          placeholder="Describe what this flag controls"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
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
            Create Flag
          </Button>
        </div>
      </div>
    </Drawer>
  )
}
