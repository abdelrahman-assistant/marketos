'use server'

import { revalidatePath } from 'next/cache'
import { requireUser, requireWorkspaceOwner, requireContentOwner, requireWorkspaceAccess } from '@/lib/actions/auth'
import { checkMonthlyPostLimit } from '@/lib/actions/billing'
import { assertNotPast } from '@/lib/calendar/validation'
import type { Content } from '@/types'

async function enrichApproverNames<T extends { approved_by: string | null }>(
  supabase: Awaited<ReturnType<typeof requireUser>>['supabase'],
  rows: T[],
): Promise<(T & { approver_name: string | null })[]> {
  const ids = [...new Set(rows.map((r) => r.approved_by).filter((id): id is string => !!id))]
  if (ids.length === 0) return rows.map((r) => ({ ...r, approver_name: null }))

  const { data: profiles, error } = await supabase
    .from('profiles')
    .select('id, display_name')
    .in('id', ids)

  if (error) throw new Error(error.message)

  const nameMap = new Map((profiles || []).map((p) => [p.id, p.display_name]))
  return rows.map((r) => ({ ...r, approver_name: r.approved_by ? nameMap.get(r.approved_by) ?? null : null }))
}

export async function getPlannedContent(workspaceId: string, monthStart: string, monthEnd: string) {
  await requireWorkspaceAccess(workspaceId)
  const { supabase } = await requireUser()

  const { data, error } = await supabase
    .from('content')
    .select('*')
    .eq('workspace_id', workspaceId)
    .is('deleted_at', null)
    .gte('planned_at', monthStart)
    .lt('planned_at', monthEnd)
    .order('planned_at', { ascending: true })

  if (error) throw new Error(error.message)
  return data as Content[]
}

export async function getContents(workspaceId: string) {
  await requireWorkspaceAccess(workspaceId)
  const { supabase } = await requireUser()

  const { data, error } = await supabase
    .from('content')
    .select('*')
    .eq('workspace_id', workspaceId)
    .is('deleted_at', null)
    .order('updated_at', { ascending: false })

  if (error) throw new Error(error.message)
  return enrichApproverNames(supabase, data as Content[])
}

export async function getContent(id: string) {
  const { supabase } = await requireUser()

  const { data, error } = await supabase
    .from('content')
    .select('*, workspaces(owner_id)')
    .eq('id', id)
    .single()

  if (error) throw new Error(error.message)
  if (!data) throw new Error('Content not found')

  const content = data as Content & { workspaces: { owner_id: string } }
  await requireWorkspaceAccess(content.workspace_id)

  const [enriched] = await enrichApproverNames(supabase, [content])
  return enriched
}

export interface CreateContentData {
  platform?: Content['platform']
  platforms?: Content['platforms']
  title?: string
  caption?: string
  status?: Content['status']
  assigned_to?: string | null
  campaign_id?: string | null
  media_urls?: string[]
  planned_at?: string | null
}

export async function createContent(workspaceId: string, data: CreateContentData = {}) {
  await requireWorkspaceOwner(workspaceId)
  const { supabase } = await requireUser()

  const limitCheck = await checkMonthlyPostLimit(workspaceId)
  if (!limitCheck.allowed) {
    throw new Error(
      `You've reached the monthly limit of ${limitCheck.limit} posts on the Free plan. Upgrade to Pro for unlimited posts.`,
    )
  }

  if (data.assigned_to) await assertAssigneeIsMember(workspaceId, data.assigned_to)
  if (data.planned_at) assertNotPast(data.planned_at, 'planned date')

  const platforms = data.platforms?.length
    ? data.platforms
    : data.platform
      ? [data.platform]
      : []

  const { data: inserted, error } = await supabase
    .from('content')
    .insert({
      workspace_id: workspaceId,
      title: data.title ?? '',
      caption: data.caption ?? '',
      platform: platforms[0] ?? 'instagram',
      platforms,
      status: data.status ?? 'draft',
      assigned_to: data.assigned_to ?? null,
      campaign_id: data.campaign_id ?? null,
      media_urls: data.media_urls ?? [],
      planned_at: data.planned_at ?? null,
    })
    .select()
    .single()

  if (error) throw new Error(error.message)
  revalidatePath('/content')
  revalidatePath('/calendar')
  return inserted as Content
}

export async function duplicateContent(id: string) {
  const { supabase } = await requireUser()

  const { data: original } = await supabase
    .from('content')
    .select('*, workspaces(owner_id)')
    .eq('id', id)
    .single()

  if (!original) throw new Error('Content not found')
  await requireWorkspaceAccess(original.workspace_id, 'manager')

  const limitCheck = await checkMonthlyPostLimit(original.workspace_id)
  if (!limitCheck.allowed) {
    throw new Error(
      `You've reached the monthly limit of ${limitCheck.limit} posts on the Free plan. Upgrade to Pro for unlimited posts.`,
    )
  }

  const { data: copy, error } = await supabase
    .from('content')
    .insert({
      workspace_id: original.workspace_id,
      title: original.title ? `${original.title} (copy)` : '',
      caption: original.caption ?? '',
      platform: original.platform ?? 'instagram',
      platforms: original.platforms?.length ? original.platforms : [original.platform ?? 'instagram'],
      status: 'draft',
      assigned_to: null,
      reviewer_id: null,
      review_notes: null,
      submitted_for_review_at: null,
      approved_by: null,
      approved_at: null,
      planned_at: null,
      campaign_id: original.campaign_id ?? null,
      media_urls: original.media_urls ?? [],
    })
    .select()
    .single()

  if (error) throw new Error(error.message)
  revalidatePath('/content')
  revalidatePath('/calendar')
  return copy as Content
}

export async function updateContent(id: string, updates: Partial<Content>) {
  const { supabase, user } = await requireUser()

  const { data: content } = await supabase
    .from('content')
    .select('id, workspace_id, status, assigned_to')
    .eq('id', id)
    .single()

  if (!content) throw new Error('Content not found')

  const { role } = await requireWorkspaceAccess(content.workspace_id)

  const isManager = role === 'manager' || role === 'admin'
  const isAssigned = content.assigned_to === user.id

  if (!isManager) {
    if (!isAssigned) throw new Error('Forbidden')
    const forbidden: (keyof Content)[] = ['status', 'assigned_to', 'reviewer_id', 'review_notes']
    const touchesForbidden = forbidden.some((key) => (updates as Record<string, unknown>)[key] !== undefined)
    if (touchesForbidden) throw new Error('Forbidden')
  }

  if (updates.assigned_to !== undefined && updates.assigned_to !== null && isManager) {
    await assertAssigneeIsMember(content.workspace_id, updates.assigned_to)
  }

  // Past-date protection: planned_at drives the Marketing Calendar, so it can
  // never be moved to a strictly past date (today is allowed).
  if (updates.planned_at !== undefined && updates.planned_at !== null) {
    assertNotPast(updates.planned_at, 'planned date')
  }

  const safe = { ...updates }
  delete (safe as Record<string, unknown>)['workspace_id']
  delete (safe as Record<string, unknown>)['id']
  delete (safe as Record<string, unknown>)['created_at']
  delete (safe as Record<string, unknown>)['updated_at']
  delete (safe as Record<string, unknown>)['deleted_at']

  const { error } = await supabase
    .from('content')
    .update({ ...safe, updated_at: new Date().toISOString() })
    .eq('id', id)

  if (error) throw new Error(error.message)

  // Sync status to linked planning item (Planning → Content Studio workflow)
  if (safe.status && safe.status !== content.status) {
    const planningStatusMap: Record<string, string> = {
      draft: 'draft',
      in_review: 'draft',
      changes_requested: 'draft',
      approved: 'scheduled',
      ready: 'published',
    }
    const planningStatus = planningStatusMap[safe.status as string]
    if (planningStatus) {
      await supabase
        .from('planning_items')
        .update({ status: planningStatus, updated_at: new Date().toISOString() })
        .eq('content_id', id)
        .is('deleted_at', null)
    }
  }

  revalidatePath('/content')
  revalidatePath('/calendar')
  revalidatePath('/planning')
}

async function assertAssigneeIsMember(workspaceId: string, assigneeId: string) {
  const { supabase } = await requireUser()
  const { data: member } = await supabase
    .from('workspace_members')
    .select('id')
    .eq('workspace_id', workspaceId)
    .eq('user_id', assigneeId)
    .not('accepted_at', 'is', null)
    .maybeSingle()
  if (!member) throw new Error('Assignee must be a member of this workspace')
}

export async function softDeleteContent(id: string) {
  await requireContentOwner(id)
  const { supabase } = await requireUser()

  const { error } = await supabase
    .from('content')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', id)

  if (error) throw new Error(error.message)
  revalidatePath('/content')
  revalidatePath('/calendar')
  revalidatePath('/planning')
}

export async function restoreContent(id: string) {
  await requireContentOwner(id)
  const { supabase } = await requireUser()

  const { data, error } = await supabase
    .from('content')
    .update({ deleted_at: null, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single()

  if (error) throw new Error(error.message)
  revalidatePath('/content')
  return data as Content
}
