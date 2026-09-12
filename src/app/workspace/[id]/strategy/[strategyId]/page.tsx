import { notFound } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { mapStrategy } from '@/lib/mappers'
import { StrategyStudio } from '@/components/strategy-studio/StrategyStudio'
import '@/styles/strategy-editor.css'

interface PageProps {
  params: Promise<{ id: string; strategyId: string }>
}

export default async function WorkspaceStrategyStudioPage({ params }: PageProps) {
  const { id, strategyId } = await params

  let strategy = null
  try {
    const raw = await prisma.strategy.findFirst({
      where: {
        id: strategyId,
        workspaceId: id,
      },
    })
    if (raw) {
      strategy = mapStrategy(raw)
    }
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