import { Card } from '@/components/ui/Card'
import { OwnerPageHeader } from '../OwnerPageHeader'
import { createAdminClient } from '@/lib/supabase/server'
import { cookies } from 'next/headers'
import { OwnerSettingsClient } from './OwnerSettingsClient'

export default async function OwnerSettingsPage() {
  const cookieStore = await cookies()
  const supabase = createAdminClient()

  const { data: settings } = await supabase
    .from('system_settings')
    .select('key, value')
    .in('key', ['paymob.api_key', 'paymob.hmac_secret', 'paymob.integration_id', 'paymob.iframe_id'])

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
