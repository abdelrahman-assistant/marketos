'use server'

import { revalidatePath } from 'next/cache'
import { requireUser, requireWorkspaceOwner } from '@/lib/actions/auth'
import { createAdminClient } from '@/lib/supabase/server'
import { PLANNING_TEMPLATES } from '@/lib/planning-templates'
import type { PlanningDocument, PlanningItem, PlanningShare } from '@/types'

function generatePublicId(): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789'
  let id = ''
  for (let i = 0; i < 10; i++) {
    id += chars[Math.floor(Math.random() * chars.length)]
  }
  return id
}

async function assertDocumentOwner(documentId: string) {
  const { supabase } = await requireUser()

  const { data: doc } = await supabase
    .from('planning_documents')
    .select('workspace_id')
    .eq('id', documentId)
    .single()

  if (!doc) throw new Error('Planning document not found')
  await requireWorkspaceOwner(doc.workspace_id)
  return doc.workspace_id
}

export interface PlanningDocumentWithCount extends PlanningDocument {
  posts_count: number
}

export async function listPlanningDocuments(workspaceId: string): Promise<PlanningDocumentWithCount[]> {
  await requireWorkspaceOwner(workspaceId)
  const { supabase } = await requireUser()

  const { data, error } = await supabase
    .from('planning_documents')
    .select('*, planning_items(count)')
    .eq('workspace_id', workspaceId)
    .is('deleted_at', null)
    .order('updated_at', { ascending: false })

  if (error) throw new Error(error.message)

  return ((data as Array<PlanningDocument & { planning_items: { count: number }[] }>) || []).map((doc) => ({
    ...doc,
    posts_count: doc.planning_items?.[0]?.count ?? 0,
  }))
}

export async function getPlanningDocument(id: string): Promise<PlanningDocument | null> {
  const { supabase, user } = await requireUser()

  const { data: doc } = await supabase
    .from('planning_documents')
    .select('*')
    .eq('id', id)
    .is('deleted_at', null)
    .single()

  if (!doc) return null

  const { data: workspace } = await supabase
    .from('workspaces')
    .select('owner_id')
    .eq('id', doc.workspace_id)
    .single()

  if (!workspace || workspace.owner_id !== user.id) throw new Error('Forbidden')
  return doc as PlanningDocument
}

export interface CreatePlanningDocumentData {
  name: string
  brand?: string
  month?: number | null
  year?: number | null
  description?: string
  color?: string
  template?: string
}

export async function createPlanningDocument(
  workspaceId: string,
  data: CreatePlanningDocumentData,
): Promise<PlanningDocument> {
  await requireWorkspaceOwner(workspaceId)
  const { supabase, user } = await requireUser()

  const name = data.name?.trim() || 'Untitled plan'
  const templateId = data.template || 'blank'
  const template = PLANNING_TEMPLATES.find((t) => t.id === templateId)

  const ownerName =
    (user.user_metadata?.name as string) || (user.user_metadata?.full_name as string) || user.email || 'Owner'

  const { data: inserted, error } = await supabase
    .from('planning_documents')
    .insert({
      workspace_id: workspaceId,
      name,
      brand: data.brand?.trim() ?? '',
      month: data.month ?? null,
      year: data.year ?? null,
      description: data.description?.trim() ?? '',
      color: data.color || template?.color || '#7C3AED',
      template: templateId,
      status: 'draft',
      owner_name: ownerName,
    })
    .select()
    .single()

  if (error) throw new Error(error.message)
  const document = inserted as PlanningDocument

  // Seed template rows
  if (template && template.rows.length > 0) {
    const rows = template.rows.map((row) => ({
      workspace_id: workspaceId,
      document_id: document.id,
      week: row.week,
      platform: row.platform,
      content_type: row.content_type,
      topic: row.topic,
      goal: row.goal,
      content_pillar: row.content_pillar,
      campaign: row.campaign,
      cta: row.cta,
      status: row.status,
      notes: row.notes,
      content_id: null,
    }))
    const { error: seedError } = await supabase.from('planning_items').insert(rows)
    if (seedError) throw new Error(seedError.message)
  }

  revalidatePath('/planning')
  return document
}

export async function duplicatePlanningDocument(id: string): Promise<PlanningDocument> {
  const { supabase } = await requireUser()
  const workspaceId = await assertDocumentOwner(id)

  const { data: doc } = await supabase
    .from('planning_documents')
    .select('*')
    .eq('id', id)
    .single()

  if (!doc) throw new Error('Planning document not found')

  const { data: items } = await supabase
    .from('planning_items')
    .select('*')
    .eq('document_id', id)
    .is('deleted_at', null)

  const { data: inserted, error } = await supabase
    .from('planning_documents')
    .insert({
      workspace_id: workspaceId,
      name: `${doc.name} (copy)`,
      brand: doc.brand,
      month: doc.month,
      year: doc.year,
      description: doc.description,
      color: doc.color,
      template: doc.template,
      status: 'draft',
      owner_name: doc.owner_name,
    })
    .select()
    .single()

  if (error) throw new Error(error.message)
  const copy = inserted as PlanningDocument

  if (items && items.length > 0) {
    const rows = (items as PlanningItem[]).map((item) => ({
      workspace_id: workspaceId,
      document_id: copy.id,
      week: item.week,
      planned_date: item.planned_date,
      platform: item.platform,
      content_type: item.content_type,
      topic: item.topic,
      goal: item.goal,
      content_pillar: item.content_pillar,
      campaign: item.campaign,
      cta: item.cta,
      status: item.status,
      notes: item.notes,
      content_id: null,
    }))
    const { error: seedError } = await supabase.from('planning_items').insert(rows)
    if (seedError) throw new Error(seedError.message)
  }

  revalidatePath('/planning')
  return copy
}

export async function renamePlanningDocument(id: string, name: string) {
  await assertDocumentOwner(id)
  const { supabase } = await requireUser()

  const { error } = await supabase
    .from('planning_documents')
    .update({ name: name.trim() || 'Untitled plan', updated_at: new Date().toISOString() })
    .eq('id', id)

  if (error) throw new Error(error.message)
  revalidatePath('/planning')
}

export async function deletePlanningDocument(id: string) {
  await assertDocumentOwner(id)
  const { supabase } = await requireUser()

  const now = new Date().toISOString()
  const { error: docError } = await supabase
    .from('planning_documents')
    .update({ deleted_at: now })
    .eq('id', id)

  if (docError) throw new Error(docError.message)

  const { error: itemsError } = await supabase
    .from('planning_items')
    .update({ deleted_at: now })
    .eq('document_id', id)

  if (itemsError) throw new Error(itemsError.message)
  revalidatePath('/planning')
}

// ========== Share Actions (per document) ==========

export async function createPlanningShare(documentId: string): Promise<PlanningShare> {
  await assertDocumentOwner(documentId)
  const { supabase, user } = await requireUser()

  const { data: existing } = await supabase
    .from('planning_shares')
    .select('*')
    .eq('document_id', documentId)
    .is('revoked_at', null)
    .maybeSingle()

  if (existing) return existing as PlanningShare

  let publicId = generatePublicId()
  for (let attempt = 0; attempt < 5; attempt++) {
    const { data: clash } = await supabase
      .from('planning_shares')
      .select('id')
      .eq('public_id', publicId)
      .maybeSingle()
    if (!clash) break
    publicId = generatePublicId()
  }

  const { data, error } = await supabase
    .from('planning_shares')
    .insert({ document_id: documentId, public_id: publicId, created_by: user.id })
    .select()
    .single()

  if (error) throw new Error(error.message)
  revalidatePath('/planning')
  return data as PlanningShare
}

export async function getPlanningShare(documentId: string): Promise<PlanningShare | null> {
  await assertDocumentOwner(documentId)
  const { supabase } = await requireUser()

  const { data } = await supabase
    .from('planning_shares')
    .select('*')
    .eq('document_id', documentId)
    .is('revoked_at', null)
    .maybeSingle()

  return (data as PlanningShare | null) ?? null
}

export async function revokePlanningShare(shareId: string) {
  const { supabase } = await requireUser()

  const { data: share } = await supabase
    .from('planning_shares')
    .select('document_id')
    .eq('id', shareId)
    .single()

  if (!share) throw new Error('Share not found')
  await assertDocumentOwner(share.document_id)

  const { error } = await supabase
    .from('planning_shares')
    .update({ revoked_at: new Date().toISOString() })
    .eq('id', shareId)

  if (error) throw new Error(error.message)
  revalidatePath('/planning')
}

// ========== Public Share Actions ==========

export interface PublicPlanningData {
  document: PlanningDocument
  workspace: {
    name: string
    logo_url: string | null
    brand_name: string | null
  }
}

export async function getPublicPlanning(publicId: string): Promise<PublicPlanningData | null> {
  const supabase = createAdminClient()

  const { data: share } = await supabase
    .from('planning_shares')
    .select('document_id, revoked_at')
    .eq('public_id', publicId)
    .maybeSingle()

  if (!share || share.revoked_at || !share.document_id) return null

  const { data: document } = await supabase
    .from('planning_documents')
    .select('*')
    .eq('id', share.document_id)
    .is('deleted_at', null)
    .maybeSingle()

  if (!document) return null

  const { data: workspace } = await supabase
    .from('workspaces')
    .select('name, logo_url, brand_name')
    .eq('id', document.workspace_id)
    .maybeSingle()

  return {
    document: document as PlanningDocument,
    workspace: {
      name: workspace?.name ?? 'Planning',
      logo_url: workspace?.logo_url ?? null,
      brand_name: workspace?.brand_name ?? null,
    },
  }
}

export async function getPublicPlanningItems(documentId: string): Promise<PlanningItem[]> {
  const supabase = createAdminClient()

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

export async function getPublicWorkspaceBrand(workspaceId: string) {
  const supabase = createAdminClient()
  const { data: strategy } = await supabase
    .from('strategy')
    .select('brand_name, logo_url, industry')
    .eq('workspace_id', workspaceId)
    .limit(1)
    .maybeSingle()

  const { data: workspace } = await supabase
    .from('workspaces')
    .select('name, logo_url')
    .eq('id', workspaceId)
    .maybeSingle()

  return {
    brand_name: strategy?.brand_name ?? workspace?.name ?? 'Workspace',
    logo_url: strategy?.logo_url ?? workspace?.logo_url ?? null,
  }
}
