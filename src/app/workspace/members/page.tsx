import { redirect } from 'next/navigation'
import { requireUser } from '@/lib/guards'
import { rpc } from '@/lib/api-client'
import { getWorkspaceManagementData } from '@/lib/actions/workspace'
import { getAgencyMembers } from '@/lib/actions/members'
import { getUnreadCount } from '@/lib/actions/notifications'
import { WorkspaceTopBar, type WorkspaceUser } from '../WorkspaceManager'
import { AgencyMembers } from './AgencyMembers'

export const metadata = { title: 'Members' }

export default async function AgencyMembersPage() {
  const user = await requireUser()
  const profile = await rpc<{ displayName: string | null; avatarUrl: string | null } | null>('app', 'profileBasic')
  const workspaces = await getWorkspaceManagementData()
  if (workspaces.length === 0) redirect('/workspace')
  if (!workspaces.some((w) => w.is_owner)) redirect(`/workspace/${workspaces[0].id}/dashboard`)

  const [data, unreadRes] = await Promise.all([getAgencyMembers(), getUnreadCount()])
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
        <AgencyMembers initial={data} />
      </main>
    </div>
  )
}
