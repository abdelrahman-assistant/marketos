
import { prisma } from '@/lib/prisma'

import fs from 'fs/promises'
import path from 'path'
import { getFileType, UPLOAD_DIR } from '@/lib/upload'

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

  // The Files library shows only uploads made for the library. Post
  // attachments ('post'), workspace logos, avatars and strategy assets live in
  // their own flows and must never appear here.
  const files = await prisma.mediaFile.findMany({
    where: { userId, purpose: { notIn: ['post', 'avatar', 'logo', 'strategy'] } },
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
/**
 * Record a file that the caller has already written to UPLOAD_DIR (the MCP
 * endpoint writes it in-process, so the bytes never travel through the API).
 * Only the metadata crosses this boundary.
 */
export async function registerUploaded(
  ctx: ApiCtx | null,
  input: { storedName?: string; filename?: string; mimeType?: string; size?: number; purpose?: string },
) {
  const user = ctx?.user ?? null
  if (!user) throw new Error('Unauthorized')
  const storedName = String(input?.storedName ?? '')
  if (!/^[A-Za-z0-9._-]+$/.test(storedName) || storedName.includes('..')) throw new Error('Invalid stored file name')
  const mimeType = String(input?.mimeType ?? '')
  const fileType = getFileType(mimeType)
  if (!fileType) throw new Error('Unsupported file type')
  const size = Number(input?.size)
  if (!Number.isFinite(size) || size <= 0) throw new Error('Invalid file size')
  const mediaFile = await prisma.mediaFile.create({
    data: {
      userId: user.id,
      fileType,
      mimeType,
      filename: String(input?.filename || storedName).slice(0, 200),
      storedName,
      path: path.join(UPLOAD_DIR, storedName),
      publicUrl: `/uploads/${storedName}`,
      size,
      purpose: String(input?.purpose || 'content').slice(0, 40),
    },
  })
  return { id: mediaFile.id, url: mediaFile.publicUrl, filename: mediaFile.filename, mime_type: mediaFile.mimeType, size: mediaFile.size }
}

export const mediaFileHandlers: Record<string, Handler> = {
  getMediaFiles: getMediaFiles as unknown as Handler,
  deleteMediaFileHard: deleteMediaFileHard as unknown as Handler,
  registerUploaded: registerUploaded as unknown as Handler,
  getMediaFileByShareToken: ((_ctx: ApiCtx | null, ...a: unknown[]) => ((getMediaFileByShareToken) as unknown as (...x: unknown[]) => Promise<unknown>)(...a)) as Handler,
}
