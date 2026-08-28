import { getCurrentUser } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { getWorkspace, getUserWorkspaceId } from '@/lib/workspace'
import { listSwotCards } from '@/lib/actions/swot'
import { getWorkspaceMembers, getWorkspaceRole } from '@/lib/actions/members'
import { SwotBoard } from '@/components/swot/SwotBoard'
import type { SwotCard } from '@/types'
import { getServerLang, makeServerT } from '@/lib/i18n/server'


export default async function SwotPage() {
  const t = makeServerT(await getServerLang())
  const user = await getCurrentUser()
  if (!user) return null

  const workspaceId = await getUserWorkspaceId()
  const workspace = await getWorkspace()

  if (!workspaceId || !workspace) {
    return (
      <div className="flex items-center justify-center py-16">
        <p className="text-sm text-[var(--color-text-muted)]">
          {t('Create a workspace to get started.')}
        </p>
      </div>
    )
  }

  let cards: SwotCard[] = []
  let initialError: string | null = null
  try {
    cards = await listSwotCards(workspaceId)
  } catch (err) {
    initialError = err instanceof Error ? err.message : t('Failed to load SWOT board')
  }

  let roleOptions: { id: string; name: string }[] = []
  try {
    const members = await getWorkspaceMembers(workspaceId)

    const ownerProfile = await prisma.profile.findUnique({
      where: { userId: workspace.owner_id },
      select: { displayName: true },
    })
    const ownerName = ownerProfile?.displayName || t('Owner')

    roleOptions = [
      { id: workspace.owner_id, name: ownerName },
      ...members
        .filter((m) => m.user_id)
        .map((m) => ({ id: m.user_id!, name: m.display_name || m.email || t('Member') })),
    ]
  } catch {
    roleOptions = []
  }
  const role = await getWorkspaceRole(workspaceId)

  return (
    <SwotBoard
      workspaceId={workspaceId}
      workspaceName={workspace.name}
      initialCards={cards}
      initialError={initialError}
      role={role}
      memberOptions={roleOptions}
    />
  )
}
