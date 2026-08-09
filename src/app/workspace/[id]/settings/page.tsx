import { redirect } from 'next/navigation'
import { getCurrentPlanInfo, getPlans } from '@/lib/actions/billing'
import { getConnectedAccounts, getPublishLogsByWorkspace } from '@/lib/actions/publishing'
import { getReferralCount } from '@/lib/actions/referrals'
import { getWorkspaceRole, requireWorkspaceAccess } from '@/lib/actions/members'
import { getWorkspaceModuleMinRole } from '@/lib/navigation'
import SettingsClient from '@/app/(dashboard)/settings/SettingsClient'

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function WorkspaceSettingsPage({ params }: PageProps) {
  const { id } = await params

  const access = await requireWorkspaceAccess(id, getWorkspaceModuleMinRole('settings') ?? 'viewer').catch(
    () => null,
  )
  if (!access) redirect(`/workspace/${id}/dashboard`)

  const role = await getWorkspaceRole(id)

  const [current, allPlans, rawConnectedAccounts, publishLogs, referralCount] = await Promise.all([
    getCurrentPlanInfo(),
    getPlans(),
    getConnectedAccounts(id),
    getPublishLogsByWorkspace(id),
    getReferralCount(id),
  ])

  const connectedAccounts = rawConnectedAccounts.map((a) => ({
    id: a.id,
    workspace_id: a.workspace_id,
    platform: a.platform,
    account_name: a.account_name,
    account_id: a.account_id,
    token_expires_at: a.token_expires_at,
    status: a.status,
    created_at: a.created_at,
    updated_at: a.updated_at,
  }))

  return (
    <SettingsClient
      current={current}
      allPlans={allPlans}
      workspaceId={id}
      connectedAccounts={connectedAccounts}
      publishLogs={publishLogs}
      canPublish={current.plan.has_publishing}
      subscription={current.subscription}
      referralCount={referralCount}
      role={role}
    />
  )
}