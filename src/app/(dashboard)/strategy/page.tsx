import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { StrategyLibrary } from '@/components/strategy-studio/StrategyLibrary'
import { listStrategies } from '@/lib/actions/strategy'
import { getServerLang, makeServerT } from '@/lib/i18n/server'


export default async function StrategyPage() {
  const t = makeServerT(await getServerLang())
  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)

  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { data: workspaces } = await supabase
    .from('workspaces')
    .select('id')
    .eq('owner_id', user?.id)
    .is('deleted_at', null)
    .limit(1)

  const workspaceId = workspaces?.[0]?.id || null

  if (!workspaceId) {
    return (
      <div className="flex items-center justify-center py-16">
        <p className="text-sm text-[var(--color-text-muted)]">
          {t('Create a workspace to get started.')}
        </p>
      </div>
    )
  }

  let strategies: Awaited<ReturnType<typeof listStrategies>> = []
  let initialError: string | null = null
  try {
    strategies = await listStrategies(workspaceId)
  } catch (err) {
    initialError = err instanceof Error ? err.message : t('Failed to load strategies')
  }

  return (
    <StrategyLibrary
      workspaceId={workspaceId}
      initialStrategies={strategies}
      initialError={initialError}
    />
  )
}
