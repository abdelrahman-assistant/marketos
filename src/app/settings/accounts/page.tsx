import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { getConnectedAccounts } from '@/lib/actions/publishing'
import { getCurrentPlanInfo } from '@/lib/actions/billing'
import { AccountsClient } from './AccountsClient'

export default async function AccountsPage() {
  const user = await getCurrentUser()
  if (!user) redirect('/login')

  const owned = await prisma.workspace.findFirst({
    where: { ownerId: user.id, deletedAt: null },
    select: { id: true },
  })
  let workspaceId = owned?.id || null

  if (!workspaceId) {
    const memberWorkspace = await prisma.workspaceMember.findFirst({
      where: { userId: user.id, acceptedAt: { not: null } },
      select: { workspaceId: true },
    })
    workspaceId = memberWorkspace?.workspaceId || null
  }

  const [rawAccounts, planInfo] = await Promise.all([
    workspaceId ? getConnectedAccounts(workspaceId) : Promise.resolve([]),
    getCurrentPlanInfo(),
  ])

  const initialAccounts = rawAccounts.map((a) => ({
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
    <AccountsClient
      workspaceId={workspaceId}
      initialAccounts={initialAccounts}
      canPublish={planInfo.plan.has_publishing}
    />
  )
}
