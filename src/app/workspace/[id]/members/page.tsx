import { redirect } from 'next/navigation'
import { getWorkspaceRole, requireWorkspaceAccess, getOwnedWorkspaces } from '@/lib/actions/members'
import { getWorkspaceModuleMinRole } from '@/lib/navigation'
import { TeamPage } from '@/components/members/TeamPage'
import { getServerLang, makeServerT } from '@/lib/i18n/server'

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function WorkspaceMembersPage({ params }: PageProps) {
  const t = makeServerT(await getServerLang())
  const { id } = await params

  const access = await requireWorkspaceAccess(id, getWorkspaceModuleMinRole('members') ?? 'viewer').catch(() => null)
  if (!access) redirect(`/workspace/${id}/dashboard`)

  const [role, ownedWorkspaces] = await Promise.all([
    getWorkspaceRole(id),
    getOwnedWorkspaces(),
  ])

  return (
    <div>
      <h1 className="text-xl font-bold text-[var(--color-text-primary)] mb-6">{t('Members')}</h1>
      <TeamPage workspaceId={id} currentRole={role} ownedWorkspaces={ownedWorkspaces} />
    </div>
  )
}