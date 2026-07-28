import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { getCurrentPlanInfo, getPlans } from '@/lib/actions/billing'
import { getConnectedAccounts, getPublishLogsByWorkspace } from '@/lib/actions/publishing'
import { getReferralCount } from '@/lib/actions/referrals'
import { getWorkspaceRole } from '@/lib/actions/members'
import SettingsClient from './SettingsClient'

export default async function SettingsPage() {
  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)
  const { data: { user } } = await supabase.auth.getUser()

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

  const role = workspaceId ? await getWorkspaceRole(workspaceId) : null

  const [current, allPlans, connectedAccounts, publishLogs, referralCount] = await Promise.all([
    getCurrentPlanInfo(),
    getPlans(),
    workspaceId ? getConnectedAccounts(workspaceId) : Promise.resolve([]),
    workspaceId ? getPublishLogsByWorkspace(workspaceId) : Promise.resolve([]),
    workspaceId ? getReferralCount(workspaceId) : Promise.resolve(0),
  ])

  return (
    <SettingsClient
      current={current}
      allPlans={allPlans}
      workspaceId={workspaceId}
      connectedAccounts={connectedAccounts}
      publishLogs={publishLogs}
      canPublish={current.plan.has_publishing}
      subscription={current.subscription}
      referralCount={referralCount}
      role={role}
    />
  )
}
