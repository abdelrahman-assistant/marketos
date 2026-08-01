'use client'

import { useState } from 'react'
import { AlertTriangle } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { useToast } from '@/components/ui/Toast'
import { resetPlatformData } from '@/lib/actions/admin-settings'

export function DangerZoneSection() {
  const { toast } = useToast()
  const [showConfirm, setShowConfirm] = useState(false)
  const [loading, setLoading] = useState(false)

  const handleReset = async () => {
    setLoading(true)
    try {
      await resetPlatformData()
      toast('success', 'Platform data reset successfully')
      setShowConfirm(false)
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'Failed to reset platform data')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <Card>
        <h3 className="text-sm font-semibold mb-3">Danger Zone</h3>
        <p className="text-xs text-[var(--color-text-muted)] mb-3">Actions here are irreversible.</p>
        <Button
          variant="danger"
          onClick={() => setShowConfirm(true)}
        >
          <AlertTriangle className="h-4 w-4" />
          Reset Platform Data
        </Button>
      </Card>

      <ConfirmDialog
        open={showConfirm}
        onClose={() => setShowConfirm(false)}
        onConfirm={handleReset}
        title="Reset Platform Data?"
        message="This will permanently delete all publish logs, media, content, campaigns, and workspace members. This action cannot be undone."
        confirmLabel="Reset Everything"
        variant="danger"
        loading={loading}
      />
    </>
  )
}
