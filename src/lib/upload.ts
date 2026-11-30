import path from 'path'
import fs from 'fs/promises'
import { randomUUID } from 'crypto'

// IMPORTANT: In production Docker, mount a volume:
// docker-compose.yml: volumes: - ./uploads:/app/public/uploads
// This ensures files persist across container restarts/rebuilds.
export const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(process.cwd(), 'public', 'uploads')

export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
export const DOC_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/msword',
]

export type FileType = 'image' | 'video' | 'pdf' | 'docx' | 'sheet'

export const FILE_SIZE_LIMITS = {
  image: 10 * 1024 * 1024, // 10MB
  video: 50 * 1024 * 1024, // 50MB
  document: 20 * 1024 * 1024, // 20MB
}

export function getFileType(mimeType: string): FileType | null {
  if (IMAGE_TYPES.includes(mimeType)) return 'image'
  if (mimeType === 'video/mp4') return 'video'
  if (mimeType === 'application/pdf') return 'pdf'
  if (mimeType.includes('wordprocessingml') || mimeType === 'application/msword') return 'docx'
  if (mimeType.includes('spreadsheetml')) return 'sheet'
  return null
}

export async function saveFileLocally(
  buffer: Buffer,
  originalName: string,
  mimeType: string,
  userId: string,
): Promise<{ storedName: string; path: string; publicUrl: string }> {
  await fs.mkdir(UPLOAD_DIR, { recursive: true })

  const ext = extForMime(mimeType)
  const storedName = `${randomUUID()}-${randomUUID()}${ext}`
  const filePath = path.join(UPLOAD_DIR, storedName)

  await fs.writeFile(filePath, buffer)

  return {
    storedName,
    path: filePath,
    publicUrl: `/uploads/${storedName}`,
  }
}

const MIME_EXT: Record<string, string> = {
  'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif',
  'video/mp4': '.mp4', 'application/pdf': '.pdf', 'application/msword': '.doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': '.xlsx',
}

/** Extension is chosen by the server from the verified type, never from the client filename. */
export function extForMime(mime: string): string {
  return MIME_EXT[mime] || '.bin'
}

const startsWith = (b: Buffer, sig: number[], off = 0) => sig.every((v, i) => b[off + i] === v)

/** Magic-byte check: the declared MIME must match the real file content. */
export function matchesMagic(buf: Buffer, mime: string): boolean {
  if (buf.length < 12) return false
  switch (mime) {
    case 'image/jpeg': return startsWith(buf, [0xff, 0xd8, 0xff])
    case 'image/png': return startsWith(buf, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
    case 'image/gif': return startsWith(buf, [0x47, 0x49, 0x46, 0x38])
    case 'image/webp': return startsWith(buf, [0x52, 0x49, 0x46, 0x46]) && startsWith(buf, [0x57, 0x45, 0x42, 0x50], 8)
    case 'video/mp4': return startsWith(buf, [0x66, 0x74, 0x79, 0x70], 4)
    case 'application/pdf': return startsWith(buf, [0x25, 0x50, 0x44, 0x46])
    case 'application/msword': return startsWith(buf, [0xd0, 0xcf, 0x11, 0xe0])
    default:
      if (mime.includes('wordprocessingml') || mime.includes('spreadsheetml')) return startsWith(buf, [0x50, 0x4b, 0x03, 0x04])
      return false
  }
}
