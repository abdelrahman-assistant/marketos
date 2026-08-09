'use server'

import { revalidatePath } from 'next/cache'
import { requireUser, requireWorkspaceOwner, requireWorkspaceAccess } from '@/lib/actions/auth'
import type { PlanningItem } from '@/types'

async function getDocumentWorkspaceId(documentId: string) {
  const { supabase } = await requireUser()

  const { data: doc } = await supabase
    .from('planning_documents')
    .select('workspace_id')
    .eq('id', documentId)
    .single()

  if (!doc) throw new Error('Planning document not found')
  await requireWorkspaceAccess(doc.workspace_id)
  return doc.workspace_id
}

async function assertPlanningOwner(planningId: string) {
  const { supabase } = await requireUser()

  const { data: item } = await supabase
    .from('planning_items')
    .select('workspace_id, document_id')
    .eq('id', planningId)
    .single()

  if (!item) throw new Error('Planning item not found')
  await requireWorkspaceOwner(item.workspace_id)
  return item
}

// ========== CRUD Actions ==========

export async function listPlanningItems(documentId: string): Promise<PlanningItem[]> {
  await getDocumentWorkspaceId(documentId)
  const { supabase } = await requireUser()

  const { data, error } = await supabase
    .from('planning_items')
    .select('*')
    .eq('document_id', documentId)
    .is('deleted_at', null)
    .order('planned_date', { ascending: true, nullsFirst: false })
    .order('created_at', { ascending: false })

  if (error) throw new Error(error.message)
  return (data as PlanningItem[]) || []
}

export interface CreatePlanningItemData {
  week?: string
  planned_date?: string | null
  platform?: string
  content_type?: string
  topic?: string
  goal?: string
  content_pillar?: string
  campaign?: string | null
  cta?: string | null
  status?: string
  notes?: string | null
}

export async function createPlanningItem(
  documentId: string,
  data: CreatePlanningItemData = {},
): Promise<PlanningItem> {
  const workspaceId = await getDocumentWorkspaceId(documentId)
  const { supabase } = await requireUser()

  const { data: inserted, error } = await supabase
    .from('planning_items')
    .insert({
      workspace_id: workspaceId,
      document_id: documentId,
      week: data.week ?? '',
      planned_date: data.planned_date ?? null,
      platform: data.platform ?? 'instagram',
      content_type: data.content_type ?? 'post',
      topic: data.topic ?? '',
      goal: data.goal ?? '',
      content_pillar: data.content_pillar ?? '',
      campaign: data.campaign ?? null,
      cta: data.cta ?? null,
      status: data.status ?? 'planning',
      notes: data.notes ?? null,
      content_id: null,
    })
    .select()
    .single()

  if (error) throw new Error(error.message)
  revalidatePath('/planning')
  return inserted as PlanningItem
}

export async function updatePlanningItem(
  id: string,
  updates: Partial<PlanningItem>,
): Promise<PlanningItem> {
  await assertPlanningOwner(id)
  const { supabase } = await requireUser()

  const safe = { ...updates }
  delete (safe as Record<string, unknown>)['id']
  delete (safe as Record<string, unknown>)['workspace_id']
  delete (safe as Record<string, unknown>)['document_id']
  delete (safe as Record<string, unknown>)['created_at']
  delete (safe as Record<string, unknown>)['deleted_at']

  const { data: updated, error } = await supabase
    .from('planning_items')
    .update({ ...safe, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single()

  if (error) throw new Error(error.message)
  revalidatePath('/planning')
  return updated as PlanningItem
}

export async function deletePlanningItem(id: string): Promise<void> {
  await assertPlanningOwner(id)
  const { supabase } = await requireUser()

  const { error } = await supabase
    .from('planning_items')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', id)

  if (error) throw new Error(error.message)
  revalidatePath('/planning')
}

// ========== Calendar integration ==========

export async function listPlanningItemsInRange(
  workspaceId: string,
  start: string,
  end: string,
): Promise<PlanningItem[]> {
  await requireWorkspaceAccess(workspaceId)
  const { supabase } = await requireUser()

  const { data, error } = await supabase
    .from('planning_items')
    .select('*')
    .eq('workspace_id', workspaceId)
    .is('deleted_at', null)
    .gte('planned_date', start)
    .lt('planned_date', end)
    .order('planned_date', { ascending: true })

  if (error) throw new Error(error.message)
  return (data as PlanningItem[]) || []
}

// ========== Row duplication ==========

export async function duplicatePlanningItem(id: string): Promise<PlanningItem> {
  await assertPlanningOwner(id)
  const { supabase } = await requireUser()

  const { data: original } = await supabase
    .from('planning_items')
    .select('*')
    .eq('id', id)
    .single()

  if (!original) throw new Error('Planning item not found')

  const { data: inserted, error } = await supabase
    .from('planning_items')
    .insert({
      workspace_id: original.workspace_id,
      document_id: original.document_id,
      week: original.week,
      planned_date: original.planned_date,
      platform: original.platform,
      content_type: original.content_type,
      topic: original.topic,
      goal: original.goal,
      content_pillar: original.content_pillar,
      campaign: original.campaign,
      cta: original.cta,
      status: original.status,
      notes: original.notes,
      content_id: null,
    })
    .select()
    .single()

  if (error) throw new Error(error.message)
  revalidatePath('/planning')
  return inserted as PlanningItem
}
