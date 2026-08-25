import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { getPublishLogsByWorkspace, getConnectedAccounts } from '@/lib/actions/publishing'
import { getCurrentPlanInfo } from '@/lib/actions/billing'
import { PublishingClient } from './PublishingClient'
import { getServerLang, makeServerT } from '@/lib/i18n/server'


export default async function PublishingPage() {
  const t = makeServerT(await getServerLang())
  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)

  const { data: { user } } = await supabase.auth.getUser()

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
      .limit(1)

    workspaceId = memberWorkspaces?.[0]?.workspace_id || null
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
