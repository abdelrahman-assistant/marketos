import { AlertCircle } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { OwnerPageHeader } from '../OwnerPageHeader'
import { createAdminClient } from '@/lib/supabase/server'
import { cookies } from 'next/headers'
import { OwnerSettingsClient } from './OwnerSettingsClient'

export default async function OwnerSettingsPage() {
  const supabase = createAdminClient()

  let settings: { key: string; value: unknown }[] | null = null
  let error: string | null = null

  try {
    const { data } = await supabase
      .from('system_settings')
      .select('key, value')
      .in('key', ['paymob.api_key', 'paymob.hmac_secret', 'paymob.integration_id', 'paymob.iframe_id'])
    settings = data
  } catch (e) {
    error = e instanceof Error ? e.message : 'Failed to load settings'
  }

  if (error) {
    return (
      <div>
        <OwnerPageHeader title="Platform Settings" description="Configure global platform settings." />
        <div className="flex items-center gap-2 p-4 rounded-[var(--radius-md)] bg-[var(--color-danger)]/10 text-sm text-[var(--color-danger)]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      </div>
    )
  }

  const paymobConfig = {
    apiKey: (settings?.find((s: { key: string }) => s.key === 'paymob.api_key')?.value as string) || process.env.PAYMOB_API_KEY || '',
    hmacSecret: (settings?.find((s: { key: string }) => s.key === 'paymob.hmac_secret')?.value as string) || process.env.PAYMOB_HMAC_SECRET || '',
    integrationId: (settings?.find((s: { key: string }) => s.key === 'paymob.integration_id')?.value as string) || process.env.PAYMOB_INTEGRATION_ID || '',
    iframeId: (settings?.find((s: { key: string }) => s.key === 'paymob.iframe_id')?.value as string) || process.env.PAYMOB_IFRAME_ID || '',
  }

  const hasEnvFallback = !!(process.env.PAYMOB_API_KEY && process.env.PAYMOB_HMAC_SECRET)

  return (
    <div>
      <OwnerPageHeader title="Platform Settings" description="Configure global platform settings." />
      <div className="space-y-6">
        <Card>
          <h3 className="text-sm font-semibold mb-3">General</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1">Platform Name</label>
              <input type="text" defaultValue="MarketOS" className="w-full px-3 py-2 text-sm rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-primary)]" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1">Support Email</label>
              <input type="email" defaultValue="support@marketos.com" className="w-full px-3 py-2 text-sm rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-primary)]" />
            </div>
          </div>
        </Card>

        <OwnerSettingsClient initialConfig={paymobConfig} hasEnvFallback={hasEnvFallback} />

        <Card>
          <h3 className="text-sm font-semibold mb-3">Danger Zone</h3>
          <p className="text-xs text-[var(--color-text-muted)] mb-3">Actions here are irreversible.</p>
          <button className="px-4 py-2 text-xs font-medium text-white bg-[var(--color-danger)] rounded-[var(--radius-md)] hover:opacity-90 transition-opacity">
            Reset Platform Data
          </button>
        </Card>
      </div>
    </div>
  )
}
