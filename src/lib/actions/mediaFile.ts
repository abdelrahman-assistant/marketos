'use server'

import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/lib/auth'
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
export async function getMediaFiles(userId: string): Promise<MediaFileItem[]> {
  const user = await getCurrentUser()
  if (!user || user.id !== userId) return []

  const files = await prisma.mediaFile.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
  })

  return files.map((f) => ({ ...f, source: 'local' as const }))
}

// Hard delete — removes from DB AND from disk.
export async function deleteMediaFileHard(id: string, userId: string): Promise<void> {
  const user = await getCurrentUser()
  if (!user) throw new Error('Unauthorized')

  const file = await prisma.mediaFile.findFirst({
    where: { id, userId },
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
  await prisma.mediaFile.delete({ where: { id } })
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