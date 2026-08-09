'use server'

import { revalidatePath } from 'next/cache'
import { requireUser, requireWorkspaceOwner, requireWorkspaceAccess } from '@/lib/actions/auth'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import type { SharedLink, Content } from '@/types'

export async function getShareLink(workspaceId: string) {
  await requireWorkspaceAccess(workspaceId)
  const { supabase } = await requireUser()

  const { data } = await supabase
    .from('shared_links')
    .select('*')
    .eq('workspace_id', workspaceId)
    .maybeSingle()

  return data as SharedLink | null
}

export async function createShareLink(workspaceId: string) {
  await requireWorkspaceOwner(workspaceId)
  const { supabase } = await requireUser()

  const { data, error } = await supabase
    .from('shared_links')
    .insert({ workspace_id: workspaceId })
    .select()
    .single()

  if (error) throw new Error(error.message)
  revalidatePath('/calendar')
  return data as SharedLink
}

export async function toggleShareLink(id: string, isActive: boolean) {
  const { supabase } = await requireUser()

  const { data: link } = await supabase
    .from('shared_links')
    .select('workspace_id')
    .eq('id', id)
    .single()

  if (!link) throw new Error('Share link not found')
  await requireWorkspaceOwner(link.workspace_id)

  const { error } = await supabase
    .from('shared_links')
    .update({ is_active: isActive })
    .eq('id', id)

  if (error) throw new Error(error.message)
  revalidatePath('/calendar')
}

export async function getShareLinkBySlug(slug: string) {
  const supabase = createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  )
  const { data } = await supabase
    .from('shared_links')
    .select('*, workspaces(name)')
    .eq('slug', slug)
    .eq('is_active', true)
    .maybeSingle()

  return data as SharedLink & { workspaces: { name: string } } | null
}

export async function getPublicWorkspaceBrand(workspaceId: string) {
  const supabase = createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  )
  const { data } = await supabase
    .from('strategy')
    .select('brand_name, logo_url, industry')
    .eq('workspace_id', workspaceId)
    .maybeSingle()

  return data as { brand_name: string; logo_url: string; industry: string } | null
}

export async function getPublicContent(workspaceId: string, start: string, end: string) {
  const supabase = createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  )
  const { data } = await supabase
    .from('content')
    .select('*')
    .eq('workspace_id', workspaceId)
    .is('deleted_at', null)
    .gte('scheduled_at', start)
    .lt('scheduled_at', end)
    .order('scheduled_at', { ascending: true })

  return data as Content[]
}
