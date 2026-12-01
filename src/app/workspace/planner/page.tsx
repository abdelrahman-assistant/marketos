import { redirect } from 'next/navigation'
import { requireUser } from '@/lib/guards'
import { rpc } from '@/lib/api-client'
import { getWorkspaceManagementData } from '@/lib/actions/workspace'
import { getUnreadCount } from '@/lib/actions/notifications'
import { getPlannerOverview } from '@/lib/actions/planner'
import { WorkspaceTopBar, type WorkspaceUser } from '../WorkspaceManager'
import { PlannerBoard } from './PlannerBoard'

export const metadata = { title: 'Planner' }

export default async function PlannerPage({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  const user = await requireUser()
  const { month } = await searchParams
  const profile = await rpc<{ displayName: string | null; avatarUrl: string | null } | null>('app', 'profileBasic')
  const workspaces = await getWorkspaceManagementData()
  if (workspaces.length === 0) redirect('/workspace')
  const safeMonth = month && /^\d{4}-(0[1-9]|1[0-2])$/.test(month) ? month : undefined
  const [data, unreadRes] = await Promise.all([getPlannerOverview(safeMonth), getUnreadCount()])
  const workspaceUser: WorkspaceUser = {
    name: profile?.displayName || user.displayName || user.email?.split('@')[0] || 'Admin',
    email: user.email || null,
    avatarUrl: profile?.avatarUrl || user.avatarUrl || null,
  }
  return (
    <div className="min-h-screen bg-[var(--color-page)]">
      <WorkspaceTopBar user={workspaceUser} unreadCount={unreadRes.ok ? unreadRes.data : 0} />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <PlannerBoard data={data} />
      </main>
    </div>
  )
}
