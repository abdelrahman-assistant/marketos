import { redirect } from 'next/navigation'
import { getAgencyMembers } from '@/lib/actions/members'
import { AgencyMembers } from '@/app/workspace/members/AgencyMembers'

export const metadata = { title: 'Members' }

export default async function WorkspaceMembersPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const data = await getAgencyMembers().catch(() => null)
  if (!data || !data.workspaces.some((w) => w.id === id)) redirect(`/workspace/${id}/dashboard`)
  return <AgencyMembers initial={data} workspaceId={id} />
}
