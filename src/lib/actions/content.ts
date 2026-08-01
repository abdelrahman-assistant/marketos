'use server'

import { revalidatePath } from 'next/cache'
import { requireUser, requireWorkspaceOwner, requireContentOwner } from '@/lib/actions/auth'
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

export async function createContent(workspaceId: string) {
  await requireWorkspaceOwner(workspaceId)
  const { supabase } = await requireUser()

  const { data, error } = await supabase
    .from('content')
    .insert({ workspace_id: workspaceId, title: '', caption: '', platform: 'instagram', status: 'draft' })
    .select()
    .single()

  if (error) throw new Error(error.message)
  revalidatePath('/content')
  return data as Content
}

export async function updateContent(id: string, updates: Partial<Content>) {
  const { supabase, user } = await requireUser()

  const { data: content } = await supabase
    .from('content')
    .select('id, workspace_id')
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
  revalidatePath('/content')
  revalidatePath('/calendar')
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
