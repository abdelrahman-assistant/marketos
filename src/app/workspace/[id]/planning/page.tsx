import { getCurrentUser } from '@/lib/auth'
import { rpc } from '@/lib/api-client'
import { listPlanningDocuments } from '@/lib/actions/planning-documents'
import { must, mustAsync } from '@/lib/action-result'
import { PlanningLibraryClient } from '@/components/planning/PlanningLibraryClient'
import type { PlanningDocumentWithCount } from '@/lib/actions/planning-documents'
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
    documents = must(await listPlanningDocuments(id))
    itemSummary = await rpc<typeof itemSummary>('app', 'planningItemSummary', id)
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
