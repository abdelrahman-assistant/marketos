import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import { MarketingPage } from './MarketingPage'

export default async function HomePage() {
  const user = await getCurrentUser()

  if (!user) {
    return <MarketingPage />
  }

  redirect('/workspace')
}
