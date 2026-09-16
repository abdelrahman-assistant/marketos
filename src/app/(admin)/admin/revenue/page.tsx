import { prisma } from '@/lib/prisma'
import { getAdminPayments, getAdminSubscriptions } from '@/lib/actions/admin'
import { RevenueClient } from './RevenueClient'

export default async function RevenueAdminPage() {
  const [paymentsData, subscriptionsData, totalRevenueRes, activeCount, trialCount, failedCount] = await Promise.all([
    getAdminPayments(1, 20),
    getAdminSubscriptions(1, 20),
    prisma.payment.aggregate({
      where: { status: 'completed' },
      _sum: { amountEgp: true },
    }),
    prisma.subscription.count({
      where: { status: 'active', deletedAt: null },
    }),
    prisma.subscription.count({
      where: { status: 'trial', deletedAt: null },
    }),
    prisma.payment.count({
      where: { status: 'failed' },
    }),
  ])

  const stats = {
    totalRevenue: totalRevenueRes._sum.amountEgp || 0,
    activeCount,
    trialCount,
    failedCount,
  }

  return (
    <RevenueClient
      stats={stats}
      initialPayments={paymentsData}
      initialSubscriptions={subscriptionsData}
    />
  )
}
