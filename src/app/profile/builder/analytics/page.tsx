import { getPortfolioAnalytics } from '@/lib/actions/portfolio'
import { requireUser } from '@/lib/guards'
import { redirect } from 'next/navigation'
import { AnalyticsDashboard } from '@/components/portfolio/analytics/AnalyticsDashboard'

export const metadata = {
  title: 'Portfolio Analytics | PortfolioHub',
}

export default async function PortfolioAnalyticsPage() {
  await requireUser()

  let data
  try {
    data = await getPortfolioAnalytics()
  } catch (error: unknown) {
    if (error instanceof Error && error.message.includes('Forbidden')) {
      redirect('/workspace?error=forbidden_portfolio')
    }
    throw error
  }

  return <AnalyticsDashboard data={data} />
}
