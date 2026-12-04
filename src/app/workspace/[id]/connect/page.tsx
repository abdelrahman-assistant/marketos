import { redirect } from 'next/navigation'
import { requireWorkspaceAccess } from '@/lib/actions/members'
import { ConnectAccounts } from '@/components/ConnectAccounts'
import { PublishingSettings } from '@/app/workspace/[id]/settings/PublishingSettings'
import { PublishSlotsCard } from '@/components/PublishSlotsCard'
import { isAdminUser } from '@/lib/actions/admin'
import { getServerLang, makeServerT } from '@/lib/i18n/server'

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function ConnectAccountsPage({ params }: PageProps) {
  const t = makeServerT(await getServerLang())
  const { id } = await params
  const access = await requireWorkspaceAccess(id, 'viewer').catch(() => null)
  if (!access) redirect(`/workspace/${id}/dashboard`)
  // Provider choice and keys are platform-owner only (server enforces it too).
  const owner = await isAdminUser(access.user.id)
  const canPublish = access.permissions.includes('channels') && owner.ok && owner.data === true
  return (
    <div className="space-y-10">
      <div>
        <h1 className="mb-6 text-xl font-bold text-[var(--color-text-primary)]">{t('Connect Accounts')}</h1>
        <ConnectAccounts workspaceId={id} />
      </div>
      {access.permissions.includes('publish') ? <PublishSlotsCard workspaceId={id} canEdit /> : null}
      {canPublish ? <PublishingSettings workspaceId={id} /> : null}
    </div>
  )
}
