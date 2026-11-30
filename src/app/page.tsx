import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import { getSubscriptionSettings } from '@/lib/subscription-settings'
import { MarketingPage } from './MarketingPage'

export default async function HomePage() {
  const user = await getCurrentUser()

  if (!user) {
    const settings = await getSubscriptionSettings()
    return (
      <MarketingPage
        isLoggedIn={false}
        subscriptionSettings={settings}
      />
    )
  }

  redirect('/workspace/overview')
}
