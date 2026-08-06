import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { getPublishingAnalytics } from '@/lib/actions/analytics'
import { getUserWorkspaceId } from '@/lib/workspace'
import { AnalyticsClient } from './AnalyticsClient'

export default async function AnalyticsPage() {
  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const workspaceId = await getUserWorkspaceId()
  const analytics = workspaceId ? await getPublishingAnalytics(workspaceId) : null

  return <AnalyticsClient workspaceId={workspaceId} analytics={analytics} />
}
