import { getAdminAllPlans, getSystemSettings } from '@/lib/actions/admin'
import { SettingsClient } from './SettingsClient'

export default async function SettingsAdminPage() {
  const [plans, settings] = await Promise.all([
    getAdminAllPlans(),
    getSystemSettings(),
  ])

  return <SettingsClient initialPlans={plans} initialSettings={settings} />
}
