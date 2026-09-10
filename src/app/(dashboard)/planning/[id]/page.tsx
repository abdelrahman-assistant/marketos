import { notFound, redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { getPlanningDocument } from '@/lib/actions/planning-documents'
import { listPlanningItems } from '@/lib/actions/planning'
import { PlanningSheet } from '@/components/planning/PlanningSheet'
import type { PlanningItem } from '@/types'

interface Props {
  params: Promise<{ id: string }>
}

export default async function PlanningEditorPage({ params }: Props) {
  const { id } = await params

  const user = await getCurrentUser()
  if (!user) redirect('/login')

  const [document, initialItems] = await Promise.all([
    getPlanningDocument(id).catch(() => null),
    listPlanningItems(id).catch(() => [] as PlanningItem[]),
  ])

  if (!document) notFound()

  // Latest strategy title for the sidebar's linked strategy section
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
    <>
      <style>{`
        .scrollable-table {
          --muted: var(--color-surface-secondary, #f5f5f7);
          --border: var(--color-border, #e0e0e0);
          --primary: var(--color-primary, #0066cc);
        }
        .scrollable-table::-webkit-scrollbar { height: 12px; }
        .scrollable-table::-webkit-scrollbar-track { background: var(--muted); border-radius: 6px; }
        .scrollable-table::-webkit-scrollbar-thumb { background: var(--border); border-radius: 6px; }
        .scrollable-table::-webkit-scrollbar-thumb:hover { background: var(--primary); }
      `}</style>
      <PlanningSheet
        workspaceId={document.workspace_id}
        document={document}
        initialItems={initialItems}
        strategyTitle={strategyTitle}
      />
    </>
  )
}
