'use server'


import { rpc } from '@/lib/api-client'
import type * as H from '@/api/handlers/media'
import type { MediaItem } from '@/types'
import type { DeleteMediaOutcome } from '@/api/handlers/media'
export type { DeleteMediaOutcome } from '@/api/handlers/media'
type R<F> = F extends (...a: never[]) => Promise<infer T> ? T : never

export async function getMedia(workspaceId: string): Promise<MediaItem[]> {
  const result = await rpc<R<typeof H.getMedia>>('media', 'getMedia', workspaceId)
  return result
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
  const result = await rpc<R<typeof H.createMedia>>('media', 'createMedia', workspaceId, data)
  return result
}

export async function deleteMedia(id: string, workspaceId: string): Promise<void> {
  const result = await rpc<R<typeof H.deleteMedia>>('media', 'deleteMedia', id, workspaceId)
  return result
}

export async function getMediaById(id: string): Promise<MediaItem | null> {
  const result = await rpc<R<typeof H.getMediaById>>('media', 'getMediaById', id)
  return result
}

export async function deleteMediaBatch(ids: string[], workspaceId: string): Promise<void> {
  const result = await rpc<R<typeof H.deleteMediaBatch>>('media', 'deleteMediaBatch', ids, workspaceId)
  return result
}

export async function countMediaReferences(workspaceId: string, url: string): Promise<number> {
  const result = await rpc<R<typeof H.countMediaReferences>>('media', 'countMediaReferences', workspaceId, url)
  return result
}

export async function deleteMediaSafe(id: string, workspaceId: string): Promise<DeleteMediaOutcome> {
  const result = await rpc<R<typeof H.deleteMediaSafe>>('media', 'deleteMediaSafe', id, workspaceId)
  return result
}

