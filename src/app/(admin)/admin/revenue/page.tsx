import { rpc } from '@/lib/api-client'
import { getAdminPayments, getAdminSubscriptions } from '@/lib/actions/admin'
import { RevenueClient } from './RevenueClient'

export default async function RevenueAdminPage() {
  const [paymentsData, subscriptionsData, stats] = await Promise.all([
    getAdminPayments(1, 20),
    getAdminSubscriptions(1, 20),
    rpc<{ totalRevenue: number; activeCount: number; trialCount: number; failedCount: number }>('admin', 'revenueStats'),
  ])

  return (
    <RevenueClient
      stats={stats}
      initialPayments={paymentsData}
      initialSubscriptions={subscriptionsData}
    />
  )
}
