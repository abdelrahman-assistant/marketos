import { rpc } from '@/lib/api-client'
import { getAdminPayments, getAdminSubscriptions } from '@/lib/actions/admin'
import { must, mustAsync } from '@/lib/action-result'
import { RevenueClient } from './RevenueClient'
import { getPaymentEnvironment } from '@/lib/payments/env'

export default async function RevenueAdminPage() {
  const [paymentsData, subscriptionsData, stats] = await Promise.all([
    mustAsync(getAdminPayments(1, 20)),
    mustAsync(getAdminSubscriptions(1, 20)),
    rpc<{ totalRevenue: number; activeCount: number; payingCount: number; trialCount: number; failedCount: number }>('admin', 'revenueStats'),
  ])

  return (
    <RevenueClient
      stats={stats}
      paymentEnv={await getPaymentEnvironment()}
      initialPayments={paymentsData}
      initialSubscriptions={subscriptionsData}
    />
  )
}
