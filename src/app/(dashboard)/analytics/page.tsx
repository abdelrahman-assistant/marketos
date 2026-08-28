import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import { getPublishingAnalytics } from '@/lib/actions/analytics'
import { getUserWorkspaceId } from '@/lib/workspace'
import { AnalyticsClient } from './AnalyticsClient'

export default async function AnalyticsPage() {
  const user = await getCurrentUser()
  if (!user) redirect('/login')

  const workspaceId = await getUserWorkspaceId()
  const analytics = workspaceId ? await getPublishingAnalytics(workspaceId) : null

  return <AnalyticsClient workspaceId={workspaceId} analytics={analytics} />
}
