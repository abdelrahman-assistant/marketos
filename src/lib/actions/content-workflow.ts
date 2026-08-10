'use server'

import { revalidatePath } from 'next/cache'
import { requireUser, requireWorkspaceAccess } from '@/lib/actions/auth'
import { canTransition, isContentStatus, type ContentStatus } from '@/lib/content/workflow'

interface ContentRow {
  id: string
  workspace_id: string
  status: string
  assigned_to: string | null
  reviewer_id: string | null
  created_by: string | null
}

export interface ContentWorkflowResult {
  success: boolean
  content_id: string
  status: ContentStatus
}

async function loadContent(supabase: Awaited<ReturnType<typeof requireUser>>['supabase'], id: string) {
  const { data, error } = await supabase
    .from('content')
    .select('id, workspace_id, status, assigned_to, reviewer_id, created_by')
    .eq('id', id)
    .is('deleted_at', null)
    .single()

  if (error || !data) throw new Error('Content not found')
  return data as ContentRow
}

async function transition(
  contentId: string,
  to: ContentStatus,
  extra: Record<string, unknown>,
  permission: 'manager_or_assignee' | 'manager_or_reviewer' | 'manager',
) {
  const { supabase, user } = await requireUser()
  const content = await loadContent(supabase, contentId)

  const { role } = await requireWorkspaceAccess(content.workspace_id)
  const isManager = role === 'admin' || role === 'manager'

  const allowed =
    permission === 'manager'
      ? isManager
      : permission === 'manager_or_reviewer'
        ? isManager || content.reviewer_id === user.id
        : isManager || content.assigned_to === user.id

  if (!allowed) throw new Error('Forbidden')

  if (!isContentStatus(content.status) || !canTransition(content.status, to)) {
    throw new Error(`Cannot move content from ${content.status} to ${to}`)
  }

  const { error } = await supabase
    .from('content')
    .update({ status: to, ...extra, updated_at: new Date().toISOString() })
    .eq('id', contentId)

  if (error) throw new Error(error.message)

  revalidatePath('/content')
  revalidatePath('/planning')
  return { success: true, content_id: contentId, status: to } satisfies ContentWorkflowResult
}

export async function submitContentForReview(contentId: string): Promise<ContentWorkflowResult> {
  return transition(contentId, 'in_review', { submitted_for_review_at: new Date().toISOString() }, 'manager_or_assignee')
}

export async function requestContentChanges(
  contentId: string,
  notes: string,
): Promise<ContentWorkflowResult> {
  const { supabase, user } = await requireUser()
  const content = await loadContent(supabase, contentId)
  const { role } = await requireWorkspaceAccess(content.workspace_id)
  const isManager = role === 'admin' || role === 'manager'

  if (!isManager && content.reviewer_id !== user.id) throw new Error('Forbidden')

  const trimmed = notes.trim()
  if (!trimmed) throw new Error('Review notes are required when requesting changes')

  if (!isContentStatus(content.status) || !canTransition(content.status, 'changes_requested')) {
    throw new Error(`Cannot move content from ${content.status} to changes_requested`)
  }

  const { error } = await supabase
    .from('content')
    .update({
      status: 'changes_requested',
      reviewer_id: isManager ? content.reviewer_id : user.id,
      review_notes: trimmed,
      updated_at: new Date().toISOString(),
    })
    .eq('id', contentId)

  if (error) throw new Error(error.message)

  revalidatePath('/content')
  revalidatePath('/planning')
  return { success: true, content_id: contentId, status: 'changes_requested' } satisfies ContentWorkflowResult
}

export async function approveContent(contentId: string): Promise<ContentWorkflowResult> {
  const { supabase, user } = await requireUser()
  const content = await loadContent(supabase, contentId)
  const { role } = await requireWorkspaceAccess(content.workspace_id)
  const isManager = role === 'admin' || role === 'manager'

  if (!isManager && content.reviewer_id !== user.id) throw new Error('Forbidden')

  if (!isContentStatus(content.status) || !canTransition(content.status, 'approved')) {
    throw new Error(`Cannot move content from ${content.status} to approved`)
  }

  const { error } = await supabase
    .from('content')
    .update({
      status: 'approved',
      reviewer_id: isManager ? content.reviewer_id : user.id,
      approved_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', contentId)

  if (error) throw new Error(error.message)

  revalidatePath('/content')
  revalidatePath('/planning')
  return { success: true, content_id: contentId, status: 'approved' } satisfies ContentWorkflowResult
}

export async function markContentReady(contentId: string): Promise<ContentWorkflowResult> {
  return transition(contentId, 'ready', {}, 'manager')
}

export async function getReviewQueue(workspaceId: string): Promise<ContentRow[]> {
  const { supabase, user } = await requireUser()
  const { role } = await requireWorkspaceAccess(workspaceId)

  let query = supabase
    .from('content')
    .select('id, workspace_id, status, assigned_to, reviewer_id, created_by')
    .eq('workspace_id', workspaceId)
    .eq('status', 'in_review')
    .is('deleted_at', null)

  if (role !== 'admin' && role !== 'manager') {
    query = query.eq('reviewer_id', user.id)
  }

  const { data, error } = await query
  if (error) throw new Error(error.message)
  return (data as ContentRow[]) || []
}
