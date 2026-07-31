'use client'

import { useState } from 'react'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/Toast'
import { saveGeneralSetting } from '@/lib/actions/admin-settings'

interface Props {
  initialPlatformName: string
  initialSupportEmail: string
}

export function GeneralSettingsSection({ initialPlatformName, initialSupportEmail }: Props) {
  const { toast } = useToast()
  const [platformName, setPlatformName] = useState(initialPlatformName)
  const [supportEmail, setSupportEmail] = useState(initialSupportEmail)
  const [savingName, setSavingName] = useState(false)
  const [savingEmail, setSavingEmail] = useState(false)

  const handleSaveName = async () => {
    if (!platformName.trim()) { toast('error', 'Platform name cannot be empty'); return }
    setSavingName(true)
    try {
      await saveGeneralSetting('platform.name', platformName.trim())
      toast('success', 'Platform name saved')
    } catch {
      toast('error', 'Failed to save platform name')
    } finally {
      setSavingName(false)
    }
  }

  const handleSaveEmail = async () => {
    if (!supportEmail.trim()) { toast('error', 'Support email cannot be empty'); return }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(supportEmail.trim())) { toast('error', 'Invalid email format'); return }
    setSavingEmail(true)
    try {
      await saveGeneralSetting('platform.support_email', supportEmail.trim())
      toast('success', 'Support email saved')
    } catch {
      toast('error', 'Failed to save support email')
    } finally {
      setSavingEmail(false)
    }
  }

  return (
    <Card>
      <h3 className="text-sm font-semibold mb-3">General</h3>
      <div className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1">Platform Name</label>
          <div className="flex gap-2">
            <input
              type="text"
              value={platformName}
              onChange={(e) => setPlatformName(e.target.value)}
              className="flex-1 px-3 py-2 text-sm rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)]"
            />
            <Button onClick={handleSaveName} loading={savingName} disabled={!platformName.trim()}>
              Save
            </Button>
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1">Support Email</label>
          <div className="flex gap-2">
            <input
              type="email"
              value={supportEmail}
              onChange={(e) => setSupportEmail(e.target.value)}
              className="flex-1 px-3 py-2 text-sm rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)]"
            />
            <Button onClick={handleSaveEmail} loading={savingEmail} disabled={!supportEmail.trim()}>
              Save
            </Button>
          </div>
        </div>
      </div>
    </Card>
  )
}
