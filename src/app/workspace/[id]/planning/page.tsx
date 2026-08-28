import { getCurrentUser } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { listPlanningDocuments } from '@/lib/actions/planning-documents'
import { PlanningLibraryClient } from '@/components/planning/PlanningLibraryClient'
import type { PlanningDocumentWithCount } from '@/lib/actions/planning-documents'
import type { PlanningItem } from '@/types'
import { getServerLang, makeServerT } from '@/lib/i18n/server'

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function WorkspacePlanningPage({ params }: PageProps) {
  const { id } = await params
  const t = makeServerT(await getServerLang())

  const user = await getCurrentUser()
  if (!user) return null

  let documents: PlanningDocumentWithCount[] = []
  let initialError: string | null = null
  let itemSummary: { document_id: string; platform: string; status: string }[] = []
  try {
    documents = await listPlanningDocuments(id)
    const items = await prisma.planningItem.findMany({
      where: { workspaceId: id, deletedAt: null },
      select: { documentId: true, platform: true, status: true },
    })
    itemSummary = items.map((i) => ({ document_id: i.documentId, platform: i.platform, status: i.status }))
  } catch (err) {
    initialError = err instanceof Error ? err.message : t('Failed to load planning documents')
  }

  return (
    <PlanningLibraryClient
      workspaceId={id}
      initialDocuments={documents}
      itemSummary={itemSummary}
      initialError={initialError}
    />
  )
}
