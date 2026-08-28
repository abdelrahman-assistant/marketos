import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { getCurrentPlanInfo, getPlans } from '@/lib/actions/billing'
import { getConnectedAccounts, getPublishLogsByWorkspace } from '@/lib/actions/publishing'
import { getReferralCount } from '@/lib/actions/referrals'
import { getWorkspaceRole } from '@/lib/actions/members'
import SettingsClient from './SettingsClient'

export default async function SettingsPage() {
  const user = await getCurrentUser()
  if (!user) redirect('/login')

  const owned = await prisma.workspace.findFirst({
    where: { ownerId: user.id, deletedAt: null },
    select: { id: true },
  })
  let workspaceId: string | null = owned?.id || null

  if (!workspaceId) {
    const memberWorkspace = await prisma.workspaceMember.findFirst({
      where: { userId: user.id, acceptedAt: { not: null } },
      select: { workspaceId: true },
    })
    workspaceId = memberWorkspace?.workspaceId || null
  }

  const role = workspaceId ? await getWorkspaceRole(workspaceId) : null

  if (workspaceId && role !== 'admin') {
    redirect(`/workspace/${workspaceId}/dashboard`)
  }

  const [current, allPlans, rawConnectedAccounts, publishLogs, referralCount] = await Promise.all([
    getCurrentPlanInfo(),
    getPlans(),
    workspaceId ? getConnectedAccounts(workspaceId) : Promise.resolve([]),
    workspaceId ? getPublishLogsByWorkspace(workspaceId) : Promise.resolve([]),
    workspaceId ? getReferralCount(workspaceId) : Promise.resolve(0),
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
