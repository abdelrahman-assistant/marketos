import { getAdminAllPlans, getSystemSettings } from '@/lib/actions/admin'
import { must, mustAsync } from '@/lib/action-result'
import { SettingsClient } from './SettingsClient'

export default async function SettingsAdminPage() {
  const [plans, settings] = await Promise.all([
    mustAsync(getAdminAllPlans()),
    mustAsync(getSystemSettings()),
  ])

  return <SettingsClient initialPlans={plans} initialSettings={settings} />
}
