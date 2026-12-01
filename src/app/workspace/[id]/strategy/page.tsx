import { StrategyLibrary } from '@/components/strategy-studio/StrategyLibrary'
import { listStrategies } from '@/lib/actions/strategy'
import { must, type ActionData } from '@/lib/action-result'
import { getServerLang, makeServerT } from '@/lib/i18n/server'

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function WorkspaceStrategyPage({ params }: PageProps) {
  const { id } = await params
  const t = makeServerT(await getServerLang())

  let strategies: ActionData<Awaited<ReturnType<typeof listStrategies>>> = []
  let initialError: string | null = null
  try {
    strategies = must(await listStrategies(id))
  } catch (err) {
    initialError = err instanceof Error ? err.message : t('Failed to load strategies')
  }

  return (
    <StrategyLibrary
      workspaceId={id}
      initialStrategies={strategies}
      initialError={initialError}
    />
  )
}