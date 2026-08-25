import { createClient } from '@/lib/supabase/server'
import { cookies } from 'next/headers'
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

  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)

  const { data: workspace } = await supabase
    .from('workspaces')
    .select('name, owner_id')
    .eq('id', id)
    .single()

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

    const { data: ownerProfile } = await supabase
      .from('profiles')
      .select('display_name')
      .eq('id', workspace?.owner_id)
      .maybeSingle()

    const ownerName = (ownerProfile as { display_name?: string } | null)?.display_name || t('Owner')

    roleOptions = [
      { id: workspace?.owner_id ?? '', name: ownerName },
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