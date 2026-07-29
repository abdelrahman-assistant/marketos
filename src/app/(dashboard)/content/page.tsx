import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { getWorkspaceRole } from '@/lib/actions/members'
import { getCurrentPlanInfo } from '@/lib/actions/billing'
import { ContentPage } from '@/components/ContentPage'

export default async function ContentPageWrapper() {
  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)

  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { data: owned } = await supabase
    .from('workspaces')
    .select('id')
    .eq('owner_id', user?.id)
    .is('deleted_at', null)
    .limit(1)

  let workspaceId = owned?.[0]?.id || null

  if (!workspaceId && user) {
    const { data: memberWorkspaces } = await supabase
      .from('workspace_members')
      .select('workspace_id')
      .eq('user_id', user.id)
      .not('accepted_at', 'is', null)
      .limit(1)

    workspaceId = memberWorkspaces?.[0]?.workspace_id || null
  }

  const role = workspaceId ? await getWorkspaceRole(workspaceId) : null
  const planInfo = workspaceId ? await getCurrentPlanInfo() : null
  const canPublish = planInfo?.plan?.has_publishing ?? false

  return <ContentPage workspaceId={workspaceId} role={role} canPublish={canPublish} />
}
