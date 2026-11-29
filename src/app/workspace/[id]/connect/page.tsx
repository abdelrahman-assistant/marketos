import { redirect } from 'next/navigation'
import { requireWorkspaceAccess } from '@/lib/actions/members'
import { ConnectAccounts } from '@/components/ConnectAccounts'
import { getServerLang, makeServerT } from '@/lib/i18n/server'

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function ConnectAccountsPage({ params }: PageProps) {
  const t = makeServerT(await getServerLang())
  const { id } = await params
  const access = await requireWorkspaceAccess(id, 'viewer').catch(() => null)
  if (!access) redirect(`/workspace/${id}/dashboard`)
  return (
    <div>
      <h1 className="mb-6 text-xl font-bold text-[var(--color-text-primary)]">{t('Connect Accounts')}</h1>
      <ConnectAccounts workspaceId={id} />
    </div>
  )
}
