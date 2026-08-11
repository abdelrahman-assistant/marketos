'use server'

import { revalidatePath } from 'next/cache'
import { requireUser } from '@/lib/actions/auth'
import { createAdminClient } from '@/lib/supabase/server'
import type { Content, ContentShare } from '@/types'

function generatePublicId(): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789'
  let id = ''
  for (let i = 0; i < 10; i++) {
    id += chars[Math.floor(Math.random() * chars.length)]
  }
  return id
}

async function assertOwned(contentId: string) {
  const { supabase, user } = await requireUser()

  const { data: content } = await supabase
    .from('content')
    .select('workspace_id')
    .eq('id', contentId)
    .single()

  if (!content) throw new Error('Content not found')

  const { data: workspace } = await supabase
    .from('workspaces')
    .select('owner_id')
    .eq('id', content.workspace_id)
    .single()

  if (!workspace || workspace.owner_id !== user.id) throw new Error('Forbidden')
  return content.workspace_id
}

export async function createContentShare(contentId: string): Promise<ContentShare> {
  await assertOwned(contentId)
  const { supabase, user } = await requireUser()

  const { data: existing } = await supabase
    .from('content_shares')
    .select('*')
    .eq('content_id', contentId)
    .is('revoked_at', null)
    .maybeSingle()

  if (existing) return existing as ContentShare

  let publicId = generatePublicId()
  for (let attempt = 0; attempt < 5; attempt++) {
    const { data: clash } = await supabase
      .from('content_shares')
      .select('id')
      .eq('public_id', publicId)
      .maybeSingle()
    if (!clash) break
    publicId = generatePublicId()
  }

  const { data, error } = await supabase
    .from('content_shares')
    .insert({ content_id: contentId, public_id: publicId, created_by: user.id })
    .select()
    .single()

  if (error) throw new Error(error.message)
  revalidatePath('/content')
  return data as ContentShare
}

export async function revokeContentShare(shareId: string) {
  const { supabase } = await requireUser()

  const { data: share } = await supabase
    .from('content_shares')
    .select('content_id')
    .eq('id', shareId)
    .single()

  if (!share) throw new Error('Share not found')
  await assertOwned(share.content_id)

  const { error } = await supabase
    .from('content_shares')
    .update({ revoked_at: new Date().toISOString() })
    .eq('id', shareId)

  if (error) throw new Error(error.message)
  revalidatePath('/content')
}

export async function getContentShare(contentId: string): Promise<ContentShare | null> {
  await assertOwned(contentId)
  const { supabase } = await requireUser()

  const { data } = await supabase
    .from('content_shares')
    .select('*')
    .eq('content_id', contentId)
    .is('revoked_at', null)
    .maybeSingle()

  return (data as ContentShare | null) ?? null
}

export interface PublicContentShareData {
  content: Content
  workspace: {
    name: string
    logo_url: string | null
    brand_name: string | null
  }
}

export async function getPublicContentShare(publicId: string): Promise<PublicContentShareData | null> {
  const supabase = createAdminClient()

  const { data: share } = await supabase
    .from('content_shares')
    .select('content_id, revoked_at')
    .eq('public_id', publicId)
    .maybeSingle()

  if (!share || share.revoked_at) return null

  const { data: content } = await supabase
    .from('content')
    .select('*')
    .eq('id', share.content_id)
    .is('deleted_at', null)
    .maybeSingle()

  if (!content) return null

  const { data: workspace } = await supabase
    .from('workspaces')
    .select('name, brand_name, logo_url')
    .eq('id', content.workspace_id)
    .maybeSingle()

  return {
    content: content as Content,
    workspace: {
      name: workspace?.name ?? 'Workspace',
      logo_url: workspace?.logo_url ?? null,
      brand_name: workspace?.brand_name ?? null,
    },
  }
}
