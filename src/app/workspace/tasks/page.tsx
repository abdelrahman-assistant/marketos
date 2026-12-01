import { redirect } from 'next/navigation'
import { requireUser } from '@/lib/guards'
import { rpc } from '@/lib/api-client'
import { getAgencyTasks, getWorkspaceManagementData } from '@/lib/actions/workspace'
import { getUnreadCount } from '@/lib/actions/notifications'
import { WorkspaceTopBar, type WorkspaceUser } from '../WorkspaceManager'
import { AgencyTasks } from './AgencyTasks'

export const metadata = {
  title: 'All tasks',
}

export default async function AgencyTasksPage() {
  const user = await requireUser()
  const profile = await rpc<{ displayName: string | null; avatarUrl: string | null } | null>('app', 'profileBasic')
  const workspaces = await getWorkspaceManagementData()
  if (workspaces.length === 0) redirect('/workspace')

  const [tasks, unreadRes] = await Promise.all([getAgencyTasks(), getUnreadCount()])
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
        <AgencyTasks tasks={tasks} clients={workspaces.map((w) => ({ id: w.id, name: w.name }))} />
      </main>
    </div>
  )
}
