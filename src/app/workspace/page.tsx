import { redirect } from 'next/navigation'
import { requireUser } from '@/lib/guards'
import { rpc } from '@/lib/api-client'
import { getWorkspaceManagementData } from '@/lib/actions/workspace'
import { getUnreadCount } from '@/lib/actions/notifications'
import { WorkspaceManager, type WorkspaceUser } from './WorkspaceManager'

export const metadata = {
  title: 'Workspaces | MarketOS',
}

export default async function WorkspacesPage() {
  const user = await requireUser()

  const profile = await rpc<{ displayName: string | null; avatarUrl: string | null } | null>('app', 'profileBasic')

  const workspaces = await getWorkspaceManagementData()
  const unreadRes = await getUnreadCount()
  const unreadCount = unreadRes.ok ? unreadRes.data : 0

  const isAdmin = workspaces.some((w) => w.is_owner)

  // Anyone with no workspaces at all (fresh self-registered account) can
  // bootstrap their own workspace — they become the Admin of it.
  const canCreateWorkspace = isAdmin || workspaces.length === 0

  // Server-side landing: Admins (workspace owners) always get the workspace
  // directory. Managers and Employees are routed straight into their assigned
  // workspace when they have exactly one; otherwise they keep the directory,
  // which only ever lists workspaces they are assigned to.
  if (!isAdmin && workspaces.length === 1) {
    redirect(`/workspace/${workspaces[0].id}/dashboard`)
  }

  const displayName =
    profile?.displayName ||
    user.displayName ||
    user.email?.split('@')[0] ||
    'Admin'

  const workspaceUser: WorkspaceUser = {
    name: displayName,
    email: user.email || null,
    avatarUrl: profile?.avatarUrl || user.avatarUrl || null,
  }

  return <WorkspaceManager initialWorkspaces={workspaces} user={workspaceUser} canCreateWorkspace={canCreateWorkspace} unreadCount={unreadCount} />
}
