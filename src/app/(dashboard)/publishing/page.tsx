import { getCurrentUser } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { getPublishLogsByWorkspace, getConnectedAccounts } from '@/lib/actions/publishing'
import { getCurrentPlanInfo } from '@/lib/actions/billing'
import { PublishingClient } from './PublishingClient'
import { getServerLang, makeServerT } from '@/lib/i18n/server'


export default async function PublishingPage() {
  const t = makeServerT(await getServerLang())
  const user = await getCurrentUser()
  if (!user) return null

  const owned = await prisma.workspace.findFirst({
    where: { ownerId: user.id, deletedAt: null },
    select: { id: true },
  })
  let workspaceId = owned?.id || null

  if (!workspaceId && user) {
    const memberWorkspace = await prisma.workspaceMember.findFirst({
      where: { userId: user.id },
      select: { workspaceId: true },
    })
    workspaceId = memberWorkspace?.workspaceId || null
  }

  if (!workspaceId) {
    return (
      <div className="p-6 max-w-5xl mx-auto">
        <h1 className="text-xl font-bold text-[var(--color-text-primary)]">{t('Publishing')}</h1>
        <p className="text-sm text-[var(--color-text-muted)] mt-2">{t('Select a workspace to view publishing.')}</p>
      </div>
    )
  }

  const [logs, accounts] = await Promise.all([
    getPublishLogsByWorkspace(workspaceId),
    getConnectedAccounts(workspaceId),
  ])

  let canPublish = false
  try {
    const planInfo = await getCurrentPlanInfo()
    canPublish = planInfo.plan.has_publishing
  } catch {}

  return <PublishingClient workspaceId={workspaceId} initialLogs={logs} initialAccounts={accounts} canPublish={canPublish} />
}
