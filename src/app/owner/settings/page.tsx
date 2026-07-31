import { AlertCircle } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { OwnerPageHeader } from '../OwnerPageHeader'
import { createAdminClient } from '@/lib/supabase/server'
import { getGeneralSettings } from '@/lib/actions/admin-settings'
import { OwnerSettingsClient } from './OwnerSettingsClient'
import { GeneralSettingsSection } from './GeneralSettingsSection'
import { DangerZoneSection } from './DangerZoneSection'

export default async function OwnerSettingsPage() {
  const supabase = createAdminClient()

  let settings: { key: string; value: unknown }[] | null = null
  let general: { platformName: string; supportEmail: string } | null = null
  let error: string | null = null

  try {
    const [settingsResult, generalResult] = await Promise.all([
      supabase
        .from('system_settings')
        .select('key, value')
        .in('key', ['paymob.api_key', 'paymob.hmac_secret', 'paymob.integration_id', 'paymob.iframe_id']),
      getGeneralSettings(),
    ])
    settings = settingsResult.data
    general = generalResult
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
        <GeneralSettingsSection
          initialPlatformName={general!.platformName}
          initialSupportEmail={general!.supportEmail}
        />

        <OwnerSettingsClient initialConfig={paymobConfig} hasEnvFallback={hasEnvFallback} />

        <DangerZoneSection />
      </div>
    </div>
  )
}
