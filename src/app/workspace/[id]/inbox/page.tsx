import { redirect } from 'next/navigation'
import { InboxView } from '@/components/inbox/InboxView'
import { getInbox } from '@/lib/actions/inbox'
import { getWorkspaceRole } from '@/lib/actions/members'

export const dynamic = 'force-dynamic'

export default async function WorkspaceInboxPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const role = await getWorkspaceRole(id)
  if (!role) redirect(`/workspace/${id}/dashboard`)
  const data = await getInbox(id).catch(() => null)
  return <InboxView workspaceId={id} initial={data} />
}
