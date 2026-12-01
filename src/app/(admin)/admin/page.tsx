'use server'

import { getCurrentUser } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { AdminPageClient } from './AdminPageClient'
import { getAdminStats, getAdminUsers, getAllPlans } from '@/lib/actions/admin'
import { must, mustAsync } from '@/lib/action-result'

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; search?: string; plan?: string }>
}) {
  const user = await getCurrentUser()

  if (!user) {
    redirect('/login')
  }

  const { page: pageParam, search, plan: planFilter } = await searchParams

  const page = Math.max(1, parseInt(pageParam || '1') || 1)

  const [stats, usersData, plans] = await Promise.all([
    mustAsync(getAdminStats()),
    mustAsync(getAdminUsers(page, 20, search, planFilter)),
    mustAsync(getAllPlans()),
  ])

  return (
    <AdminPageClient
      stats={stats}
      usersData={usersData}
      plans={plans}
      currentPage={page}
      search={search}
      planFilter={planFilter}
      userId={user.id}
    />
  )
}
