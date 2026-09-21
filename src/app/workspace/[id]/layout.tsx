import { redirect } from 'next/navigation'
import { requireWorkspaceAccess } from '@/lib/actions/members'
import { prisma } from '@/lib/prisma'
import { getUnreadCount } from '@/lib/actions/notifications'
import { WorkspaceShell } from '@/components/workspace/WorkspaceShell'
import type { ShellWorkspace } from '@/components/workspace/WorkspaceSidebar'
import type { ShellUser } from '@/components/workspace/WorkspaceHeader'

interface LayoutProps {
  children: React.ReactNode
  params: Promise<{ id: string }>
}

export default async function WorkspaceLayout({ children, params }: LayoutProps) {
  const { id } = await params

  const access = await requireWorkspaceAccess(id, 'viewer').catch(() => null)
  if (!access) redirect('/workspace')
  const { user, role } = access

  const [workspace, profile, unreadCount] = await Promise.all([
    prisma.workspace.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        logoUrl: true,
        themeColor: true,
        suspendedAt: true,
        archivedAt: true,
        deletedAt: true,
      },
    }),
    prisma.profile.findUnique({
      where: { userId: user.id },
      select: { displayName: true, avatarUrl: true },
    }),
    getUnreadCount(),
  ])

  if (!workspace || workspace.deletedAt) redirect('/workspace')

  const shellWorkspace: ShellWorkspace = {
    id: workspace.id,
    name: workspace.name,
    logoUrl: workspace.logoUrl ?? null,
    themeColor: workspace.themeColor ?? null,
    status: workspace.archivedAt ? 'archived' : workspace.suspendedAt ? 'paused' : 'active',
  }

  const shellUser: ShellUser = {
    name: profile?.displayName || user.displayName || user.email?.split('@')[0] || 'User',
    email: user.email ?? null,
    avatarUrl: profile?.avatarUrl ?? null,
  }

  return (
    <WorkspaceShell workspace={shellWorkspace} user={shellUser} role={role} unreadCount={unreadCount}>
      {children}
    </WorkspaceShell>
  )
}
