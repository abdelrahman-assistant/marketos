'use server'

import { createClient } from '@/lib/supabase/server'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { AdminPageClient } from './AdminPageClient'
import {
  getAdminStats,
  getAdminUsers,
  getAllPlans,
  isAdminUser,
} from '@/lib/actions/admin'

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; search?: string; plan?: string }>
}) {
  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  if (!(await isAdminUser(user.id))) {
    redirect('/workspace')
  }

  const { page: pageParam, search, plan: planFilter } = await searchParams

  const page = Math.max(1, parseInt(pageParam || '1') || 1)

  const [stats, usersData, plans] = await Promise.all([
    getAdminStats(),
    getAdminUsers(page, 20, search, planFilter),
    getAllPlans(),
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
