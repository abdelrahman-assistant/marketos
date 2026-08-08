import { notFound } from 'next/navigation'
import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { getPlanningDocument } from '@/lib/actions/planning-documents'
import { listPlanningItems } from '@/lib/actions/planning'
import { PlanningSheet } from '@/components/planning/PlanningSheet'
import type { PlanningItem } from '@/types'

interface PageProps {
  params: Promise<{ id: string; planDocId: string }>
}

export default async function WorkspacePlanningEditorPage({ params }: PageProps) {
  const { id, planDocId } = await params

  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)

  const [document, initialItems] = await Promise.all([
    getPlanningDocument(planDocId).catch(() => null),
    listPlanningItems(planDocId).catch(() => [] as PlanningItem[]),
  ])

  if (!document) notFound()

  let strategyTitle: string | null = null
  try {
    const { data: strategy } = await supabase
      .from('strategy')
      .select('title')
      .eq('workspace_id', document.workspace_id)
      .is('deleted_at', null)
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle()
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