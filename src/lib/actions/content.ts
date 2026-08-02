'use server'

import { revalidatePath } from 'next/cache'
import { requireUser, requireWorkspaceOwner, requireContentOwner } from '@/lib/actions/auth'
import { checkMonthlyPostLimit } from '@/lib/actions/billing'
import type { Content } from '@/types'

export async function getScheduledContent(workspaceId: string, monthStart: string, monthEnd: string) {
  await requireWorkspaceOwner(workspaceId)
  const { supabase } = await requireUser()

  const { data, error } = await supabase
    .from('content')
    .select('*')
    .eq('workspace_id', workspaceId)
    .is('deleted_at', null)
    .gte('scheduled_at', monthStart)
    .lt('scheduled_at', monthEnd)
    .order('scheduled_at', { ascending: true })

  if (error) throw new Error(error.message)
  return data as Content[]
}

export async function getContents(workspaceId: string) {
  await requireWorkspaceOwner(workspaceId)
  const { supabase } = await requireUser()

  const { data, error } = await supabase
    .from('content')
    .select('*')
    .eq('workspace_id', workspaceId)
    .is('deleted_at', null)
    .order('updated_at', { ascending: false })

  if (error) throw new Error(error.message)
  return data as Content[]
}

export async function getContent(id: string) {
  const { supabase, user } = await requireUser()

  const { data, error } = await supabase
    .from('content')
    .select('*, workspaces(owner_id)')
    .eq('id', id)
    .single()

  if (error) throw new Error(error.message)
  if (!data) throw new Error('Content not found')

  const content = data as Content & { workspaces: { owner_id: string } }
  if (content.workspaces.owner_id !== user.id) throw new Error('Forbidden')

  return content
}

export interface CreateContentData {
  platform?: Content['platform']
  title?: string
  caption?: string
  status?: Content['status']
  scheduled_at?: string | null
  campaign_id?: string | null
  media_urls?: string[]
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

  const { data: inserted, error } = await supabase
    .from('content')
    .insert({
      workspace_id: workspaceId,
      title: data.title ?? '',
      caption: data.caption ?? '',
      platform: data.platform ?? 'instagram',
      status: data.status ?? 'draft',
      scheduled_at: data.scheduled_at ?? null,
      campaign_id: data.campaign_id ?? null,
      media_urls: data.media_urls ?? [],
    })
    .select()
    .single()

  if (error) throw new Error(error.message)
  revalidatePath('/content')
  revalidatePath('/calendar')
  return inserted as Content
}

export async function duplicateContent(id: string) {
  const { supabase, user } = await requireUser()

  const { data: original } = await supabase
    .from('content')
    .select('*, workspaces(owner_id)')
    .eq('id', id)
    .single()

  if (!original) throw new Error('Content not found')
  if (original.workspaces.owner_id !== user.id) throw new Error('Forbidden')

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
      platform: original.platform,
      status: 'draft',
      scheduled_at: null,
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
    .select('id, workspace_id, status')
    .eq('id', id)
    .single()

  if (!content) throw new Error('Content not found')

  const { data: workspace } = await supabase
    .from('workspaces')
    .select('owner_id')
    .eq('id', content.workspace_id)
    .single()

  if (!workspace || workspace.owner_id !== user.id) throw new Error('Forbidden')

  const safe = { ...updates }
  delete (safe as Record<string, unknown>)['workspace_id']
  delete (safe as Record<string, unknown>)['id']

  const { error } = await supabase
    .from('content')
    .update({ ...safe, updated_at: new Date().toISOString() })
    .eq('id', id)

  if (error) throw new Error(error.message)

  // Sync status to linked planning item (Planning → Content Studio workflow)
  if (safe.status && safe.status !== content.status) {
    const planningStatusMap: Record<string, string> = {
      draft: 'draft',
      scheduled: 'scheduled',
      published: 'published',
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
