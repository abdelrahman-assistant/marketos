import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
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

  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)

  let documents: PlanningDocumentWithCount[] = []
  let initialError: string | null = null
  let itemSummary: { document_id: string; platform: string; status: string }[] = []
  try {
    documents = await listPlanningDocuments(id)
    const { data } = await supabase
      .from('planning_items')
      .select('document_id, platform, status')
      .eq('workspace_id', id)
      .is('deleted_at', null)
    itemSummary = (data as Pick<PlanningItem, 'document_id' | 'platform' | 'status'>[]) || []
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