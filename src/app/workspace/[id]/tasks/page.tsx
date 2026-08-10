import { redirect } from 'next/navigation'
import { getWorkspaceRole, requireWorkspaceAccess } from '@/lib/actions/members'
import { getWorkspaceModuleMinRole } from '@/lib/navigation'
import { TasksPage } from '@/components/tasks/TasksPage'

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function WorkspaceTasksPage({ params }: PageProps) {
  const { id } = await params

  const access = await requireWorkspaceAccess(id, getWorkspaceModuleMinRole('tasks') ?? 'viewer').catch(() => null)
  if (!access) redirect(`/workspace/${id}/dashboard`)

  const role = await getWorkspaceRole(id)

  return (
    <div>
      <TasksPage workspaceId={id} currentRole={role} currentUserId={access.user.id} />
    </div>
  )
}
