import { notFound } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { getPlanningDocument } from '@/lib/actions/planning-documents'
import { listPlanningItems } from '@/lib/actions/planning'
import { PlanningSheet } from '@/components/planning/PlanningSheet'
import type { PlanningItem } from '@/types'

interface PageProps {
  params: Promise<{ id: string; planDocId: string }>
}

export default async function WorkspacePlanningEditorPage({ params }: PageProps) {
  const { id, planDocId } = await params

  const user = await getCurrentUser()
  if (!user) return null

  const [document, initialItems] = await Promise.all([
    getPlanningDocument(planDocId).catch(() => null),
    listPlanningItems(planDocId).catch(() => [] as PlanningItem[]),
  ])

  if (!document) notFound()

  let strategyTitle: string | null = null
  try {
    const strategy = await prisma.strategy.findFirst({
      where: { workspaceId: document.workspace_id },
      orderBy: { updatedAt: 'desc' },
      select: { title: true },
    })
    strategyTitle = strategy?.title ?? null
  } catch {
    strategyTitle = null
  }

  return (
    <PlanningSheet
      workspaceId={id}
      document={document}
      initialItems={initialItems}
      strategyTitle={strategyTitle}
    />
  )
}
