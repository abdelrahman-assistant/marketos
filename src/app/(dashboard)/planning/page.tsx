import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { listPlanningDocuments } from '@/lib/actions/planning-documents'
import { getWorkspace } from '@/lib/workspace'
import { PlanningLibraryClient } from '@/components/planning/PlanningLibraryClient'
import type { PlanningDocumentWithCount } from '@/lib/actions/planning-documents'
import type { PlanningItem } from '@/types'
import { getServerLang, makeServerT } from '@/lib/i18n/server'


export default async function PlanningPage() {
  const t = makeServerT(await getServerLang())
  const user = await getCurrentUser()
  if (!user) redirect('/login')

  const workspace = await getWorkspace()
  if (!workspace?.id) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <p className="text-sm text-[var(--color-text-muted)]">{t('Create a workspace to get started.')}</p>
      </div>
    )
  }

  let documents: PlanningDocumentWithCount[] = []
  let initialError: string | null = null
  let itemSummary: { document_id: string; platform: string; status: string }[] = []
  try {
    documents = await listPlanningDocuments(workspace.id)
    const items = await prisma.planningItem.findMany({
      where: { workspaceId: workspace.id, deletedAt: null },
      select: { documentId: true, platform: true, status: true },
    })
    itemSummary = items.map((i) => ({ document_id: i.documentId, platform: i.platform, status: i.status }))
  } catch (err) {
    initialError = err instanceof Error ? err.message : t('Failed to load planning documents')
  }

  return (
    <PlanningLibraryClient
      workspaceId={workspace.id}
      initialDocuments={documents}
      itemSummary={itemSummary}
      initialError={initialError}
    />
  )
}
