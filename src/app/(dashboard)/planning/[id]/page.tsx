import { notFound, redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { getPlanningDocument } from '@/lib/actions/planning-documents'
import { listPlanningItems } from '@/lib/actions/planning'
import { PlanningSheet } from '@/components/planning/PlanningSheet'
import type { PlanningItem } from '@/types'

interface Props {
  params: Promise<{ id: string }>
}

export default async function PlanningEditorPage({ params }: Props) {
  const { id } = await params

  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [document, initialItems] = await Promise.all([
    getPlanningDocument(id).catch(() => null),
    listPlanningItems(id).catch(() => [] as PlanningItem[]),
  ])

  if (!document) notFound()

  // Latest strategy title for the sidebar's linked strategy section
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
      workspaceId={document.workspace_id}
      document={document}
      initialItems={initialItems}
      strategyTitle={strategyTitle}
    />
  )
}
