import { getCurrentUser } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { listSwotCards } from '@/lib/actions/swot'
import { getWorkspaceMembers, getWorkspaceRole } from '@/lib/actions/members'
import { SwotBoard } from '@/components/swot/SwotBoard'
import type { SwotCard } from '@/types'
import { getServerLang, makeServerT } from '@/lib/i18n/server'

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function WorkspaceSwotPage({ params }: PageProps) {
  const { id } = await params
  const t = makeServerT(await getServerLang())

  const user = await getCurrentUser()
  if (!user) return null

  const workspace = await prisma.workspace.findUnique({
    where: { id },
    select: { name: true, ownerId: true },
  })

  let cards: SwotCard[] = []
  let initialError: string | null = null
  try {
    cards = await listSwotCards(id)
  } catch (err) {
    initialError = err instanceof Error ? err.message : t('Failed to load SWOT board')
  }

  let roleOptions: { id: string; name: string }[] = []
  try {
    const members = await getWorkspaceMembers(id)

    const ownerProfile = workspace
      ? await prisma.profile.findUnique({
          where: { userId: workspace.ownerId },
          select: { displayName: true },
        })
      : null
    const ownerName = ownerProfile?.displayName || t('Owner')

    roleOptions = [
      { id: workspace?.ownerId ?? '', name: ownerName },
      ...members
        .filter((m) => m.user_id)
        .map((m) => ({ id: m.user_id!, name: m.display_name || m.email || t('Member') })),
    ]
  } catch {
    roleOptions = []
  }
  const role = await getWorkspaceRole(id)

  return (
    <SwotBoard
      workspaceId={id}
      workspaceName={workspace?.name ?? t('Workspace')}
      initialCards={cards}
      initialError={initialError}
      role={role}
      memberOptions={roleOptions}
    />
  )
}
