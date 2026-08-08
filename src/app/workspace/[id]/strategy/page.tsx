import { StrategyLibrary } from '@/components/strategy-studio/StrategyLibrary'
import { listStrategies } from '@/lib/actions/strategy'

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function WorkspaceStrategyPage({ params }: PageProps) {
  const { id } = await params

  let strategies: Awaited<ReturnType<typeof listStrategies>> = []
  let initialError: string | null = null
  try {
    strategies = await listStrategies(id)
  } catch (err) {
    initialError = err instanceof Error ? err.message : 'Failed to load strategies'
  }

  return (
    <StrategyLibrary
      workspaceId={id}
      initialStrategies={strategies}
      initialError={initialError}
    />
  )
}