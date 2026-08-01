import { getUserWorkspaceId } from '@/lib/workspace'
import { getStrategyById } from '@/lib/actions/strategy'
import { StrategyStudio } from '@/components/strategy-studio/StrategyStudio'
import '@/styles/strategy-editor.css'

export default async function StrategyStudioPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const workspaceId = await getUserWorkspaceId()

  let strategy = null
  try {
    strategy = await getStrategyById(id)
  } catch {
    strategy = null
  }

  return (
    <StrategyStudio
      workspaceId={workspaceId}
      strategyId={id}
      initialStrategy={strategy}
    />
  )
}
