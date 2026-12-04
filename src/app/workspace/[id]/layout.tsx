import { redirect } from 'next/navigation'
import { rpc } from '@/lib/api-client'
import { WorkspaceShell } from '@/components/workspace/WorkspaceShell'
import type { ShellWorkspace } from '@/components/workspace/WorkspaceSidebar'
import type { ShellUser } from '@/components/workspace/WorkspaceHeader'

interface LayoutProps {
  children: React.ReactNode
  params: Promise<{ id: string }>
}

export default async function WorkspaceLayout({ children, params }: LayoutProps) {
  const { id } = await params

  const data = await rpc<{
    user: { id: string; email: string | null; displayName: string | null }
    role: import('@/types/roles').WorkspaceRole
    permissions: import('@/lib/member-permissions').MemberPermission[]
    workspace: { id: string; name: string; logoUrl: string | null; themeColor: string | null; suspendedAt: string | null; suspendedByAdmin: boolean; archivedAt: string | null; deletedAt: string | null } | null
    profile: { displayName: string | null; avatarUrl: string | null } | null
    unread: number
    publishAlerts?: { reconnect: { id: string; network: string; handle: string }[]; failedCount: number } | null
  }>('app', 'workspaceLayout', id).catch(() => null)
  if (!data) redirect('/workspace')
  const { user, role, permissions, workspace, profile, unread: unreadCount, publishAlerts } = data

  if (!workspace || workspace.deletedAt) redirect('/workspace')

  const shellWorkspace: ShellWorkspace = {
    id: workspace.id,
    name: workspace.name,
    logoUrl: workspace.logoUrl ?? null,
    themeColor: workspace.themeColor ?? null,
    status: workspace.archivedAt ? 'archived' : workspace.suspendedByAdmin ? 'suspended' : workspace.suspendedAt ? 'paused' : 'active',
  }

  const shellUser: ShellUser = {
    name: profile?.displayName || user.displayName || user.email?.split('@')[0] || 'User',
    email: user.email ?? null,
    avatarUrl: profile?.avatarUrl ?? null,
  }

  return (
    <WorkspaceShell
      workspace={shellWorkspace}
      user={shellUser}
      role={role}
      permissions={permissions ?? []}
      unreadCount={unreadCount}
      publishAlerts={publishAlerts ?? null}
    >
      {children}
    </WorkspaceShell>
  )
}
