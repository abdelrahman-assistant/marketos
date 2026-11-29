
import { prisma } from '@/lib/prisma'

import fs from 'fs/promises'

export interface MediaFileItem {
  id: string
  filename: string
  publicUrl: string
  mimeType: string
  size: number
  fileType: string
  shareToken: string
  createdAt: Date
  source: 'local'
}

// Get all MediaFile items for the current user.

import type { ApiCtx } from '../context'

import type { Handler } from '../rpc'
export async function getMediaFiles(ctx: ApiCtx | null, userId: string): Promise<MediaFileItem[]> {
  const user = (ctx?.user ?? null)
  if (!user || user.id !== userId) return []

  const files = await prisma.mediaFile.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
  })

  return files.map((f) => ({ ...f, source: 'local' as const }))
}

// Hard delete — removes from DB AND from disk.
export async function deleteMediaFileHard(ctx: ApiCtx | null, id: string, userId: string): Promise<void> {
  const user = (ctx?.user ?? null)
  if (!user) throw new Error('Unauthorized')
  if (user.id !== userId) throw new Error('Forbidden')

  const file = await prisma.mediaFile.findFirst({
    where: { id, userId: user.id },
  })
  if (!file) throw new Error('File not found')

  // Delete from disk
  if (file.path) {
    try {
      await fs.unlink(file.path)
    } catch (err) {
      // Log but don't fail if file already missing from disk
      console.warn('[deleteMediaFileHard] disk delete failed:', err)
    }
  }

  // Delete from DB
  await prisma.mediaFile.deleteMany({ where: { id, userId: user.id } })
}

// Get file by shareToken (public — no auth)
export async function getMediaFileByShareToken(
  shareToken: string,
): Promise<MediaFileItem | null> {
  const file = await prisma.mediaFile.findUnique({
    where: { shareToken },
  })
  if (!file) return null
  return { ...file, source: 'local' as const }
}
export const mediaFileHandlers: Record<string, Handler> = {
  getMediaFiles: getMediaFiles as unknown as Handler,
  deleteMediaFileHard: deleteMediaFileHard as unknown as Handler,
  getMediaFileByShareToken: ((_ctx: ApiCtx | null, ...a: unknown[]) => ((getMediaFileByShareToken) as unknown as (...x: unknown[]) => Promise<unknown>)(...a)) as Handler,
}
