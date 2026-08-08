import { getPublishingAnalytics } from '@/lib/actions/analytics'
import { AnalyticsClient } from '@/app/(dashboard)/analytics/AnalyticsClient'

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function WorkspaceAnalyticsPage({ params }: PageProps) {
  const { id } = await params

  const analytics = await getPublishingAnalytics(id)

  return <AnalyticsClient workspaceId={id} analytics={analytics} />
}