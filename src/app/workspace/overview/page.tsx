import { redirect } from 'next/navigation'
import { requireUser } from '@/lib/guards'
import { rpc } from '@/lib/api-client'
import { getAgencyOverview, getWorkspaceManagementData } from '@/lib/actions/workspace'
import { getUnreadCount } from '@/lib/actions/notifications'
import { WorkspaceTopBar, type WorkspaceUser } from '../WorkspaceManager'
import { AgencyDashboard } from './AgencyDashboard'

export const metadata = {
  title: 'Agency dashboard',
}

export default async function AgencyOverviewPage() {
  const user = await requireUser()
  const profile = await rpc<{ displayName: string | null; avatarUrl: string | null } | null>('app', 'profileBasic')
  const workspaces = await getWorkspaceManagementData()
  const isOwner = workspaces.some((w) => w.is_owner)

  // Same landing rule as the Workspaces page: a non-owner with one workspace goes straight into it.
  // Fresh account with no workspace yet: the Workspaces page has the create button.
  if (workspaces.length === 0) redirect('/workspace')
  if (!isOwner && workspaces.length === 1) redirect(`/workspace/${workspaces[0].id}/dashboard`)

  const [data, unreadRes] = await Promise.all([getAgencyOverview(), getUnreadCount()])
  const unreadCount = unreadRes.ok ? unreadRes.data : 0

  const workspaceUser: WorkspaceUser = {
    name: profile?.displayName || user.displayName || user.email?.split('@')[0] || 'Admin',
    email: user.email || null,
    avatarUrl: profile?.avatarUrl || user.avatarUrl || null,
  }

  return (
    <div className="min-h-screen bg-[var(--color-page)]">
      <WorkspaceTopBar user={workspaceUser} unreadCount={unreadCount} />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <AgencyDashboard data={data} />
      </main>
    </div>
  )
}
