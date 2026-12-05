import { getAdminStats, getAdminSubscriptions, getAdminUsers, getAdminWorkspaces } from '@/lib/actions/admin'
import { mustAsync } from '@/lib/action-result'
import { OverviewClient } from './OverviewClient'

export const dynamic = 'force-dynamic'

export default async function AdminOverviewPage() {
  const [stats, pastDue, recentUsers, suspendedWorkspaces] = await Promise.all([
    mustAsync(getAdminStats()),
    mustAsync(getAdminSubscriptions(1, 5, 'past_due')).catch(() => ({ subscriptions: [], total: 0, totalPages: 1 })),
    mustAsync(getAdminUsers(1, 5)).catch(() => ({ users: [], total: 0, totalPages: 1 })),
    mustAsync(getAdminWorkspaces(1, 5, undefined, 'suspended')).catch(() => ({ workspaces: [], total: 0, totalPages: 1 })),
  ])

  return (
    <OverviewClient
      stats={stats}
      pastDue={pastDue}
      recentUsers={recentUsers}
      suspendedWorkspaces={suspendedWorkspaces}
    />
  )
}
