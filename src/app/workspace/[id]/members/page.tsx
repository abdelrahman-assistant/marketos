import { getWorkspaceRole } from '@/lib/actions/members'
import { TeamPage } from '@/components/members/TeamPage'

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function WorkspaceMembersPage({ params }: PageProps) {
  const { id } = await params

  const role = await getWorkspaceRole(id)

  return (
    <div>
      <h1 className="text-xl font-bold text-[var(--color-text-primary)] mb-6">Members</h1>
      <TeamPage workspaceId={id} currentRole={role} />
    </div>
  )
}