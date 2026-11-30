import { redirect } from 'next/navigation'
import { getWorkspaceRole, requireWorkspaceAccess, getOwnedWorkspaces, getWorkspaceMembers } from '@/lib/actions/members'
import { getWorkspaceModuleMinRole } from '@/lib/navigation'
import { TeamPage } from '@/components/members/TeamPage'

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function WorkspaceMembersPage({ params }: PageProps) {
  const { id } = await params

  const access = await requireWorkspaceAccess(id, getWorkspaceModuleMinRole('members') ?? 'viewer').catch(() => null)
  if (!access) redirect(`/workspace/${id}/dashboard`)

  const [role, ownedWorkspaces, initialMembers] = await Promise.all([
    getWorkspaceRole(id),
    getOwnedWorkspaces(),
    getWorkspaceMembers(id).catch(() => undefined),
  ])

  return (
    <div>
      <TeamPage workspaceId={id} currentRole={role} ownedWorkspaces={ownedWorkspaces} initialMembers={initialMembers} />
    </div>
  )
}