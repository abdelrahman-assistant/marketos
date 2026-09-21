/* eslint-disable @typescript-eslint/no-explicit-any */
import { getOrCreateProfile } from '@/lib/actions/portfolio'
import { BuilderClient } from './BuilderClient'
import { requireUser } from '@/lib/guards'
import { redirect } from 'next/navigation'

export const metadata = {
  title: 'Portfolio Builder | PortfolioHub',
}

export default async function PortfolioBuilderPage() {
  const user = await requireUser()

  if (!user.emailVerified) {
    redirect('/profile/builder/verify-required')
  }

  let profile
  try {
    profile = await getOrCreateProfile()
  } catch (error: any) {
    if (error.message.includes('Forbidden')) {
      redirect('/workspace?error=forbidden_portfolio')
    }
    throw error
  }
  
  return <BuilderClient initialProfile={profile} />
}
