import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { getConnectedAccounts } from '@/lib/actions/publishing'
import { getCurrentPlanInfo } from '@/lib/actions/billing'
import { AccountsClient } from './AccountsClient'

export default async function AccountsPage() {
  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const { data: ownedWorkspaces } = await supabase
    .from('workspaces')
    .select('id')
    .eq('owner_id', user.id)
    .is('deleted_at', null)
    .limit(1)

  let workspaceId = ownedWorkspaces?.[0]?.id || null

  if (!workspaceId) {
    const { data: memberWorkspaces } = await supabase
      .from('workspace_members')
      .select('workspace_id')
      .eq('user_id', user.id)
      .not('accepted_at', 'is', null)
      .limit(1)

    workspaceId = memberWorkspaces?.[0]?.workspace_id || null
  }

  const [accounts, planInfo] = await Promise.all([
    workspaceId ? getConnectedAccounts(workspaceId) : Promise.resolve([]),
    getCurrentPlanInfo(),
  ])

  return (
    <AccountsClient
      workspaceId={workspaceId}
      initialAccounts={accounts}
      canPublish={planInfo.plan.has_publishing}
    />
  )
}
