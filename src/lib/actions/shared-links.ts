'use server'

import { cache } from 'react'
import { revalidatePath } from 'next/cache'
import { requireUser, requireWorkspaceOwner, requireWorkspaceAccess } from '@/lib/actions/auth'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import { createAdminClient } from '@/lib/supabase/server'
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

export const getShareLinkBySlug = cache(async (slug: string) => {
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
})

export const getPublicWorkspaceBrand = cache(async (workspaceId: string) => {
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
})

/**
 * Public calendar events for a shared workspace.
 *
 * planned_at is the canonical calendar date (migration 0059 backfilled it from
 * scheduled_at and the internal calendar is driven by planned_at). Filtering by
 * scheduled_at returns an empty calendar because almost no row has it set, and
 * the column has no index — using planned_at keeps the public presentation
 * identical to the internal calendar and hits the content_planned_at_idx index.
 *
 * The content table's RLS policies only grant reads to authenticated workspace
 * members, so a public visitor (anon key) gets zero rows back. This is the
 * server-side boundary: the caller must already have resolved a valid, active
 * share slug (getShareLinkBySlug, anon key) before this fetches that
 * workspace's scheduled content with the admin client. RLS itself is untouched.
 */
const PUBLIC_CONTENT_FIELDS = 'id, title, caption, platform, platforms, media_urls, planned_at, scheduled_at, published_at, status, created_at, updated_at'

export async function getPublicContent(workspaceId: string, start: string, end: string) {
  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from('content')
    .select(PUBLIC_CONTENT_FIELDS)
    .eq('workspace_id', workspaceId)
    .is('deleted_at', null)
    .gte('planned_at', start)
    .lt('planned_at', end)
    .order('planned_at', { ascending: true })

  if (error) throw new Error(error.message)
  return (data || []) as Content[]
}
