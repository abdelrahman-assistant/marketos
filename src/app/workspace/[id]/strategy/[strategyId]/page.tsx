import { notFound } from 'next/navigation'
import { rpc } from '@/lib/api-client'
import type { mapStrategy } from '@/lib/mappers'
import { StrategyStudio } from '@/components/strategy-studio/StrategyStudio'
import '@/styles/strategy-editor.css'

interface PageProps {
  params: Promise<{ id: string; strategyId: string }>
}

export default async function WorkspaceStrategyStudioPage({ params }: PageProps) {
  const { id, strategyId } = await params

  let strategy = null
  try {
    strategy = await rpc<ReturnType<typeof mapStrategy> | null>('app', 'strategyStudio', id, strategyId)
  } catch {
    strategy = null
  }

  if (!strategy) {
    notFound()
  }

  return (
    <StrategyStudio
      workspaceId={id}
      strategyId={strategyId}
      initialStrategy={strategy}
    />
  )
}