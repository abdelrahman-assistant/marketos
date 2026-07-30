'use server'

import { revalidatePath } from 'next/cache'
import { requirePlatformAdmin } from './admin-workspaces'
import { AuditService } from '@/lib/services/AuditService'
import type { ContentAdminRow, ContentAdminListParams, ContentUpdateData } from '@/types/admin-content'

export async function getContentList(
  params: ContentAdminListParams = {},
): Promise<{ data: ContentAdminRow[]; total: number }> {
  const { supabase } = await requirePlatformAdmin()

  const page = params.page || 1
  const pageSize = params.pageSize || 20
  const offset = (page - 1) * pageSize

  let query = supabase
    .from('content')
    .select(`
      id, title, caption, workspace_id, platform, status,
      scheduled_at, published_at, created_at, updated_at, deleted_at,
      workspaces!inner ( name )
    `, { count: 'exact' })

  if (params.search) {
    query = query.or(`title.ilike.%${params.search}%,caption.ilike.%${params.search}%`)
  }

  if (params.workspace_id) {
    query = query.eq('workspace_id', params.workspace_id)
  }

  if (params.status && params.status !== 'all') {
    if (params.status === 'deleted') {
      query = query.not('deleted_at', 'is', null)
    } else {
      query = query.is('deleted_at', null).eq('status', params.status)
    }
  } else {
    if (params.deleted !== 'only') {
      query = query.is('deleted_at', null)
    }
  }

  if (params.platform && params.platform !== 'all') {
    query = query.eq('platform', params.platform)
  }

  if (params.date_from) {
    query = query.gte('created_at', params.date_from)
  }

  if (params.date_to) {
    query = query.lte('created_at', params.date_to)
  }

  const sort = params.sort || 'created_at'
  const order = params.order || 'desc'
  query = query.order(sort, { ascending: order === 'asc' })
  query = query.range(offset, offset + pageSize - 1)

  const { data, error, count } = await query

  if (error) throw new Error(error.message)

  const rows: ContentAdminRow[] = (data || []).map((r: any) => ({
    id: r.id,
    title: r.title || null,
    caption: r.caption || null,
    workspace_id: r.workspace_id,
    workspace_name: r.workspaces?.name || null,
    platform: r.platform || null,
    status: r.status || 'draft',
    scheduled_at: r.scheduled_at || null,
    published_at: r.published_at || null,
    created_at: r.created_at,
    updated_at: r.updated_at,
    deleted_at: r.deleted_at || null,
    total_count: count || 0,
  }))

  return { data: rows, total: count || 0 }
}

export async function getContentDetail(id: string) {
  const { supabase } = await requirePlatformAdmin()

  const { data, error } = await supabase
    .from('content')
    .select('*, workspaces!inner ( name )')
    .eq('id', id)
    .single()

  if (error) throw new Error(error.message)
  return data
}

export async function updateContent(id: string, data: ContentUpdateData) {
  const { supabase, user } = await requirePlatformAdmin()

  const safe: Record<string, unknown> = {}
  if (data.title !== undefined) safe.title = data.title
  if (data.caption !== undefined) safe.caption = data.caption
  if (data.platform !== undefined) safe.platform = data.platform
  if (data.status !== undefined) safe.status = data.status
  if (data.scheduled_at !== undefined) safe.scheduled_at = data.scheduled_at
  safe.updated_at = new Date().toISOString()

  const { error } = await supabase
    .from('content')
    .update(safe)
    .eq('id', id)

  if (error) throw new Error(error.message)

  AuditService.log(supabase, 'update_content', 'content', id, { updates: safe }, user.id)

  revalidateContentPages()
}

export async function deleteContent(id: string) {
  const { supabase, user } = await requirePlatformAdmin()

  const { error } = await supabase
    .from('content')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', id)

  if (error) throw new Error(error.message)

  AuditService.log(supabase, 'delete_content', 'content', id, {}, user.id)

  revalidateContentPages()
}

export async function restoreContent(id: string) {
  const { supabase, user } = await requirePlatformAdmin()

  const { error } = await supabase
    .from('content')
    .update({ deleted_at: null, updated_at: new Date().toISOString() })
    .eq('id', id)

  if (error) throw new Error(error.message)

  AuditService.log(supabase, 'restore_content', 'content', id, {}, user.id)

  revalidateContentPages()
}

export async function bulkDeleteContent(ids: string[]) {
  const { supabase, user } = await requirePlatformAdmin()

  const { error } = await supabase
    .from('content')
    .update({ deleted_at: new Date().toISOString() })
    .in('id', ids)

  if (error) throw new Error(error.message)

  AuditService.log(supabase, 'bulk_delete_content', 'content', null, { ids }, user.id)

  revalidateContentPages()
}

export async function bulkRestoreContent(ids: string[]) {
  const { supabase, user } = await requirePlatformAdmin()

  const { error } = await supabase
    .from('content')
    .update({ deleted_at: null, updated_at: new Date().toISOString() })
    .in('id', ids)

  if (error) throw new Error(error.message)

  AuditService.log(supabase, 'bulk_restore_content', 'content', null, { ids }, user.id)

  revalidateContentPages()
}

function revalidateContentPages() {
  revalidatePath('/owner/content')
}
