'use server'

import { requireUser, requireWorkspaceAccess } from '@/lib/actions/auth'
import { prisma } from '@/lib/prisma'
import { mapMediaItem } from '@/lib/mappers'
import { destroyCloudinaryAsset } from '@/lib/cloudinary'
import type { MediaItem } from '@/types'

export async function getMedia(workspaceId: string): Promise<MediaItem[]> {
  await requireWorkspaceAccess(workspaceId)
  await requireUser()

  const rows = await prisma.media.findMany({
    where: { workspaceId, deletedAt: null },
    orderBy: { createdAt: 'desc' },
  })

  return rows.map(mapMediaItem)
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
  await requireUser()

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

export async function deleteMedia(id: string, workspaceId: string): Promise<void> {
  await requireWorkspaceAccess(workspaceId, 'manager')
  await requireUser()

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

export async function getMediaById(id: string): Promise<MediaItem | null> {
  await requireUser()

  const media = await prisma.media.findUnique({ where: { id } })
  if (!media) return null

  await requireWorkspaceAccess(media.workspaceId)
  return mapMediaItem(media)
}

export async function deleteMediaBatch(ids: string[], workspaceId: string): Promise<void> {
  await requireWorkspaceAccess(workspaceId, 'manager')
  await requireUser()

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
