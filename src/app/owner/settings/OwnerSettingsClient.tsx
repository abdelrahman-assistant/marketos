'use client'

import { useState } from 'react'
import { CheckCircle, CreditCard, ExternalLink, AlertCircle } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { updatePaymobSettings } from '@/lib/actions/billing'
import { useToast } from '@/components/ui/Toast'

interface Props {
  initialConfig: {
    apiKey: string
    hmacSecret: string
    integrationId: string
    iframeId: string
  }
  hasEnvFallback: boolean
}

export function OwnerSettingsClient({ initialConfig, hasEnvFallback }: Props) {
  const { toast } = useToast()
  const [config, setConfig] = useState(initialConfig)
  const [saving, setSaving] = useState(false)

  const allFilled = config.apiKey && config.hmacSecret && config.integrationId && config.iframeId
  const usingEnv = hasEnvFallback && !config.apiKey

  const handleSave = async () => {
    setSaving(true)
    try {
      await updatePaymobSettings(config)
      toast('success', 'Paymob settings saved')
    } catch {
      toast('error', 'Failed to save Paymob settings')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card>
      <h3 className="text-sm font-semibold mb-3">Paymob Integration</h3>

      {usingEnv && (
        <div className="flex items-center gap-2 p-3 rounded-[var(--radius-md)] bg-[var(--color-info)]/10 text-xs text-[var(--color-info)] mb-4">
          <AlertCircle className="h-4 w-4 shrink-0" />
          Using credentials from .env file. Settings below will override them.
        </div>
      )}

      <div className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1">API Key</label>
          <input
            type="password"
            value={config.apiKey}
            onChange={(e) => setConfig({ ...config, apiKey: e.target.value })}
            placeholder={usingEnv ? 'Using env var' : 'Enter Paymob API key'}
            className="w-full px-3 py-2 text-sm rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] font-mono"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1">HMAC Secret</label>
          <input
            type="password"
            value={config.hmacSecret}
            onChange={(e) => setConfig({ ...config, hmacSecret: e.target.value })}
            placeholder={usingEnv ? 'Using env var' : 'Enter HMAC secret'}
            className="w-full px-3 py-2 text-sm rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] font-mono"
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1">Integration ID</label>
            <input
              type="text"
              value={config.integrationId}
              onChange={(e) => setConfig({ ...config, integrationId: e.target.value })}
              placeholder="e.g. 123456"
              className="w-full px-3 py-2 text-sm rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1">Iframe ID</label>
            <input
              type="text"
              value={config.iframeId}
              onChange={(e) => setConfig({ ...config, iframeId: e.target.value })}
              placeholder="e.g. 789012"
              className="w-full px-3 py-2 text-sm rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] font-mono"
            />
          </div>
        </div>
        <div className="flex items-center justify-between pt-2">
          <div className="flex items-center gap-2">
            {allFilled ? (
              <span className="flex items-center gap-1 text-xs text-[var(--color-success)]">
                <CheckCircle className="h-3.5 w-3.5" />
                Ready
              </span>
            ) : (
              <span className="text-xs text-[var(--color-text-muted)]">
                Fill all fields to enable Paymob
              </span>
            )}
            <a
              href="https://docs.paymob.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 text-xs text-[var(--color-primary)] hover:underline"
            >
              Docs <ExternalLink className="h-3 w-3" />
            </a>
          </div>
          <Button variant="primary" onClick={handleSave} loading={saving} disabled={!allFilled}>
            <CreditCard className="h-4 w-4" />
            Save
          </Button>
        </div>
      </div>
    </Card>
  )
}
