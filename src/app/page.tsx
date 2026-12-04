import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import { getSubscriptionSettings } from '@/lib/subscription-settings'
import { getServerLang } from '@/lib/i18n/server'
import { getAppUrl } from '@/lib/urls'
import { homeGraph } from '@/lib/seo/structured-data'
import { MarketingPage } from './MarketingPage'

export default async function HomePage() {
  const user = await getCurrentUser()

  if (!user) {
    const [settings, lang] = await Promise.all([getSubscriptionSettings(), getServerLang()])
    return (
      <>
        {/* Organization + SoftwareApplication + FAQPage: the same facts the page
            states, in a form search engines and AI answers can read. */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(homeGraph(getAppUrl(), lang)) }}
        />
        <MarketingPage
          isLoggedIn={false}
          subscriptionSettings={settings}
        />
      </>
    )
  }

  redirect('/workspace')
}
