import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import { rpc } from '@/lib/api-client'
import { getCurrentPlanInfo } from '@/lib/actions/billing'
import { must, mustAsync } from '@/lib/action-result'
import { getSubscriptionSettings } from '@/lib/subscription-settings'
import SettingsClient from './SettingsClient'

export default async function SettingsPage() {
  const user = await getCurrentUser()
  if (!user) redirect('/login')

  const [current, data, subscriptionSettings] = await Promise.all([
    mustAsync(getCurrentPlanInfo()),
    rpc<{ profile: { displayName: string | null; avatarUrl: string | null } | null; workspacesUsed: number; postsThisMonth: number }>('app', 'settingsPageData'),
    getSubscriptionSettings(),
  ])
  const profile = data.profile

  const userData = {
    id: user.id,
    email: user.email,
    displayName: profile?.displayName || user.displayName || '',
    avatarUrl: profile?.avatarUrl || user.avatarUrl || '',
    emailVerified: user.emailVerified,
  }

  const usageStats = {
    workspacesUsed: data.workspacesUsed,
    postsThisMonth: data.postsThisMonth,
  }

  return (
    <SettingsClient
      current={current}
      subscription={current.subscription}
      user={userData}
      usageStats={usageStats}
      subscriptionSettings={subscriptionSettings}
      userName={userData.displayName || user.email.split('@')[0]}
      userEmail={user.email}
    />
  )
}
