
import { prisma } from '@/lib/prisma'
import { mapMediaItem } from '@/lib/mappers'
import { destroyCloudinaryAsset } from '@/lib/cloudinary'
import type { MediaItem } from '@/types'


import type { ApiCtx } from '../context'
import { assertWorkspaceWritable, requireUserCtx, requireWorkspaceAccessCtx } from '../guards'
import type { Handler } from '../rpc'
export async function getMedia(ctx: ApiCtx | null, workspaceId: string): Promise<MediaItem[]> {
  await requireWorkspaceAccessCtx(ctx, workspaceId)
  requireUserCtx(ctx)

  const rows = await prisma.media.findMany({ take: 2000,
    where: { workspaceId, deletedAt: null },
    orderBy: { createdAt: 'desc' },
  })

  return rows.map(mapMediaItem)
}

export async function createMedia(ctx: ApiCtx | null, 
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
  await requireWorkspaceAccessCtx(ctx, workspaceId)
  await assertWorkspaceWritable(ctx, workspaceId)
  requireUserCtx(ctx)

  const media = await prisma.media.create({
    data: {
      workspaceId,
      cloudinaryId: data.cloudinary_id,
      url: data.url,
      filename: data.filename,
      mimeType: data.mime_type,
      sizeBytes: data.size_bytes,
      width: data.width,
      height: data.height,
      altText: '',
    },
  })

  return mapMediaItem(media)
}

export async function deleteMedia(ctx: ApiCtx | null, id: string, workspaceId: string): Promise<void> {
  await requireWorkspaceAccessCtx(ctx, workspaceId, 'media')
  requireUserCtx(ctx)

  await assertWorkspaceWritable(ctx, workspaceId)
  const rows = await prisma.media.findMany({
    where: { id, workspaceId, deletedAt: null },
    select: { cloudinaryId: true },
  })

  if (rows.length) {
    await destroyCloudinaryAsset(rows[0].cloudinaryId)
  }

  await prisma.media.update({
    where: { id },
    data: { deletedAt: new Date() },
  })
}

export async function getMediaById(ctx: ApiCtx | null, id: string): Promise<MediaItem | null> {
  requireUserCtx(ctx)

  const media = await prisma.media.findUnique({ where: { id } })
  if (!media) return null

  await requireWorkspaceAccessCtx(ctx, media.workspaceId)
  return mapMediaItem(media)
}

export async function deleteMediaBatch(ctx: ApiCtx | null, ids: string[], workspaceId: string): Promise<void> {
  await requireWorkspaceAccessCtx(ctx, workspaceId, 'media')
  requireUserCtx(ctx)

  await assertWorkspaceWritable(ctx, workspaceId)
  const rows = await prisma.media.findMany({
    where: { id: { in: ids }, workspaceId, deletedAt: null },
    select: { id: true, cloudinaryId: true },
  })

  if (rows.length) {
    await Promise.all(rows.map((row) => destroyCloudinaryAsset(row.cloudinaryId)))
  }

  await prisma.media.updateMany({
    where: { id: { in: ids }, workspaceId },
    data: { deletedAt: new Date() },
  })
}

/**
 * How many live posts in this workspace still reference a media URL.
 * Posts store media URLs as plain strings, so we scan those references
 * before ever destroying a Cloudinary asset.
 */
export async function countMediaReferences(ctx: ApiCtx | null, workspaceId: string, url: string): Promise<number> {
  await requireWorkspaceAccessCtx(ctx, workspaceId)
  requireUserCtx(ctx)
  const rows = await prisma.$queryRaw<{ n: bigint }[]>`
    SELECT count(*)::bigint AS n
    FROM content
    WHERE workspace_id = ${workspaceId} AND deleted_at IS NULL AND ${url} = ANY(media_urls)`
  return Number(rows[0]?.n ?? 0)
}

export interface DeleteMediaOutcome {
  deleted: boolean
  preserved: boolean
  references: number
}

/**
 * Reference-safe delete for the Files Library.
 *
 * - Always removes the file from the library (soft delete, matching the
 *   existing pattern).
 * - The Cloudinary asset is destroyed only when nothing in the workspace
 *   still references its URL. Referenced files are kept alive so existing
 *   posts / portfolios are never broken.
 */
export async function deleteMediaSafe(ctx: ApiCtx | null, id: string, workspaceId: string): Promise<DeleteMediaOutcome> {
  await requireWorkspaceAccessCtx(ctx, workspaceId, 'media')
  requireUserCtx(ctx)

  await assertWorkspaceWritable(ctx, workspaceId)
  const media = await prisma.media.findFirst({ where: { id, workspaceId, deletedAt: null } })
  if (!media) {
    return { deleted: false, preserved: false, references: 0 }
  }

  const references = await countMediaReferences(ctx, workspaceId, media.url)
  const preserved = references > 0
  if (!preserved) {
    await destroyCloudinaryAsset(media.cloudinaryId)
  }

  await prisma.media.update({
    where: { id },
    data: { deletedAt: new Date() },
  })

  return { deleted: true, preserved, references }
}

export const mediaHandlers: Record<string, Handler> = {
  getMedia: getMedia as unknown as Handler,
  createMedia: createMedia as unknown as Handler,
  deleteMedia: deleteMedia as unknown as Handler,
  getMediaById: getMediaById as unknown as Handler,
  deleteMediaBatch: deleteMediaBatch as unknown as Handler,
  countMediaReferences: countMediaReferences as unknown as Handler,
  deleteMediaSafe: deleteMediaSafe as unknown as Handler,
}
