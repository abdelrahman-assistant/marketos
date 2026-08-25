import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { listPlanningDocuments } from '@/lib/actions/planning-documents'
import { getWorkspace } from '@/lib/workspace'
import { PlanningLibraryClient } from '@/components/planning/PlanningLibraryClient'
import type { PlanningDocumentWithCount } from '@/lib/actions/planning-documents'
import type { PlanningItem } from '@/types'
import { getServerLang, makeServerT } from '@/lib/i18n/server'


export default async function PlanningPage() {
  const t = makeServerT(await getServerLang())
  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)
  const { data: { user } } = await supabase.auth.getUser()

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
    const { data } = await supabase
      .from('planning_items')
      .select('document_id, platform, status')
      .eq('workspace_id', workspace.id)
      .is('deleted_at', null)
    itemSummary = (data as Pick<PlanningItem, 'document_id' | 'platform' | 'status'>[]) || []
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
