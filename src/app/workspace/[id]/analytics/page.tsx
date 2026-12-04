import { redirect } from 'next/navigation'
import { AnalyticsView } from '@/components/analytics/AnalyticsView'
import { getWorkspaceAnalytics } from '@/lib/actions/analytics'
import { getWorkspaceRole } from '@/lib/actions/members'

export const dynamic = 'force-dynamic'

export default async function WorkspaceAnalyticsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const role = await getWorkspaceRole(id)
  if (!role) redirect(`/workspace/${id}/dashboard`)
  const data = await getWorkspaceAnalytics(id).catch(() => null)
  return <AnalyticsView workspaceId={id} initial={data} />
}
