'use server'

import { requireUser, requireWorkspaceAccess } from '@/lib/actions/auth'
import { destroyCloudinaryAsset } from '@/lib/cloudinary'
import type { MediaItem } from '@/types'

export async function getMedia(workspaceId: string): Promise<MediaItem[]> {
  await requireWorkspaceAccess(workspaceId)
  const { supabase } = await requireUser()

  const { data } = await supabase
    .from('media')
    .select('*')
    .is('deleted_at', null)
    .eq('workspace_id', workspaceId)
    .order('created_at', { ascending: false })

  return data || []
}

export async function createMedia(
  workspaceId: string,
  data: {
    cloudinary_id: string
    url: string
    filename: string
    mime_type: string
    size_bytes: number
    width: number | null
    height: number | null
  },
): Promise<MediaItem> {
  await requireWorkspaceAccess(workspaceId)
  const { supabase } = await requireUser()

  const { data: media, error } = await supabase
    .from('media')
    .insert({
      workspace_id: workspaceId,
      ...data,
    })
    .select()
    .single()

  if (error || !media) throw new Error(error?.message || 'Failed to create media')
  return media
}

export async function deleteMedia(id: string, workspaceId: string): Promise<void> {
  await requireWorkspaceAccess(workspaceId, 'manager')
  const { supabase } = await requireUser()

  const { data: rows } = await supabase
    .from('media')
    .select('cloudinary_id')
    .eq('id', id)
    .eq('workspace_id', workspaceId)
    .is('deleted_at', null)

  if (rows?.length) {
    await destroyCloudinaryAsset(rows[0].cloudinary_id)
  }

  const { error } = await supabase
    .from('media')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', id)
    .eq('workspace_id', workspaceId)

  if (error) throw new Error(error.message)
}

export async function getMediaById(id: string): Promise<MediaItem | null> {
  const { supabase } = await requireUser()

  const { data } = await supabase
    .from('media')
    .select('*')
    .eq('id', id)
    .is('deleted_at', null)
    .single()

  if (data) await requireWorkspaceAccess((data as MediaItem).workspace_id)
  return data || null
}

export async function deleteMediaBatch(ids: string[], workspaceId: string): Promise<void> {
  await requireWorkspaceAccess(workspaceId, 'manager')
  const { supabase } = await requireUser()

  const { data: rows } = await supabase
    .from('media')
    .select('id, cloudinary_id')
    .in('id', ids)
    .eq('workspace_id', workspaceId)
    .is('deleted_at', null)

  if (rows?.length) {
    await Promise.all(rows.map((row) => destroyCloudinaryAsset(row.cloudinary_id)))
  }

  const { error } = await supabase
    .from('media')
    .update({ deleted_at: new Date().toISOString() })
    .in('id', ids)
    .eq('workspace_id', workspaceId)

  if (error) throw new Error(error.message)
}
