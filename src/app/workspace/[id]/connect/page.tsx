import { redirect } from 'next/navigation'
import { requireWorkspaceAccess } from '@/lib/actions/members'
import { ConnectAccounts } from '@/components/ConnectAccounts'
import { PublishingSettings } from '@/app/workspace/[id]/settings/PublishingSettings'
import { getServerLang, makeServerT } from '@/lib/i18n/server'

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function ConnectAccountsPage({ params }: PageProps) {
  const t = makeServerT(await getServerLang())
  const { id } = await params
  const access = await requireWorkspaceAccess(id, 'viewer').catch(() => null)
  if (!access) redirect(`/workspace/${id}/dashboard`)
  // Publishing provider keys are guarded server-side at manager level and
  // above; only show the section to members who can actually use it.
  const canPublish = access.role === 'admin' || access.role === 'manager'
  return (
    <div className="space-y-10">
      <div>
        <h1 className="mb-6 text-xl font-bold text-[var(--color-text-primary)]">{t('Connect Accounts')}</h1>
        <ConnectAccounts workspaceId={id} />
      </div>
      {canPublish ? <PublishingSettings workspaceId={id} /> : null}
    </div>
  )
}
