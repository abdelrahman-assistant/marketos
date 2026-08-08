import { getStrategyById } from '@/lib/actions/strategy'
import { StrategyStudio } from '@/components/strategy-studio/StrategyStudio'
import '@/styles/strategy-editor.css'

interface PageProps {
  params: Promise<{ id: string; strategyId: string }>
}

export default async function WorkspaceStrategyStudioPage({ params }: PageProps) {
  const { id, strategyId } = await params

  let strategy = null
  try {
    strategy = await getStrategyById(strategyId)
  } catch {
    strategy = null
  }

  return (
    <StrategyStudio
      workspaceId={id}
      strategyId={strategyId}
      initialStrategy={strategy}
    />
  )
}