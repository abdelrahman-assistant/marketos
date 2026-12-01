import { redirect } from 'next/navigation'
import { getWorkspaceMembers, getWorkspaceRole, requireWorkspaceAccess } from '@/lib/actions/members'
import { listTasks } from '@/lib/actions/tasks'
import { getWorkspaceModuleMinRole } from '@/lib/navigation'
import { TasksPage } from '@/components/tasks/TasksPage'

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function WorkspaceTasksPage({ params }: PageProps) {
  const { id } = await params

  const access = await requireWorkspaceAccess(id, getWorkspaceModuleMinRole('tasks') ?? 'viewer').catch(() => null)
  if (!access) redirect(`/workspace/${id}/dashboard`)

  const [role, initialTasks, initialMembers] = await Promise.all([
    getWorkspaceRole(id),
    listTasks(id).then((r) => (r.ok ? r.data : undefined)).catch(() => undefined),
    getWorkspaceMembers(id).catch(() => undefined),
  ])

  return (
    <div>
      <TasksPage workspaceId={id} currentRole={role} currentUserId={access.user.id} initialTasks={initialTasks} initialMembers={initialTasks ? initialMembers : undefined} />
    </div>
  )
}
