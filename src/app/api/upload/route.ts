import { ipAllowed, clientIpFrom, securityLog } from '@/lib/action-rate-limit'
import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/lib/auth'
import { deleteMediaFileHard } from '@/lib/actions/mediaFile'
import {
  getFileType,
  FILE_SIZE_LIMITS,
  saveFileLocally,
  matchesMagic,
  type FileType,
} from '@/lib/upload'


// POST /api/upload
// multipart/form-data with:
//   file: File (required)
//   purpose: 'avatar' | 'document' | 'portfolio' (optional, default: 'document')
export async function POST(req: Request) {
  try {
    const user = await getCurrentUser()
    if (!user) return Response.json({ error: 'غير مصرح' }, { status: 401 })

    const ip = clientIpFrom((n) => req.headers.get(n))
    if (!ipAllowed('upload', ip, 60, 10 * 60 * 1000) || !ipAllowed('upload-user', user.id, 60, 10 * 60 * 1000)) {
      securityLog('upload_rate_limited', { ip, userId: user.id })
      return Response.json({ error: 'محاولات كثيرة، حاول لاحقاً' }, { status: 429 })
    }

    const formData = await req.formData()
    const file = formData.get('file') as File | null
    const purpose = (formData.get('purpose') as string) || 'document'

    if (!file) {
      return Response.json({ error: 'لم يتم إرسال ملف' }, { status: 400 })
    }

    const fileType = getFileType(file.type)
    if (!fileType) {
      return Response.json(
        { error: 'نوع الملف غير مدعوم. المدعوم: صور، MP4، PDF، DOCX، XLSX' },
        { status: 400 },
      )
    }

    const limit = fileType === 'image' ? FILE_SIZE_LIMITS.image : fileType === 'video' ? FILE_SIZE_LIMITS.video : FILE_SIZE_LIMITS.document
    if (file.size > limit) {
      return Response.json(
        { error: `حجم الملف كبير. الحد الأقصى: ${limit / 1024 / 1024}MB` },
        { status: 400 },
      )
    }

    const buffer = Buffer.from(await file.arrayBuffer())
    if (!matchesMagic(buffer, file.type)) {
      securityLog('upload_magic_mismatch', { userId: user.id, mime: file.type })
      return Response.json({ error: 'محتوى الملف لا يطابق نوعه' }, { status: 400 })
    }

    if (fileType === 'image') {
      return await handleImageUpload(buffer, file, user.id, purpose)
    }

    return await handleDocumentUpload(buffer, file, user.id, fileType, purpose)
  } catch (err) {
    console.error('[upload]', err)
    return Response.json({ error: 'فشل الرفع، حاول مرة أخرى' }, { status: 500 })
  }
}

async function handleImageUpload(
  buffer: Buffer,
  file: File,
  userId: string,
  purpose: string,
): Promise<Response> {
  // Process on upload: auto-rotate, strip all metadata (EXIF/GPS), resize, convert to WebP.
  // GIFs are kept as-is (animation). Only the file path is stored in the database.
  if (file.type === 'image/gif') return handleDocumentUpload(buffer, file, userId, 'image', purpose)
  // Content media (library + post attachments) is stored byte-for-byte: no re-compression, no resizing.
  // Only avatars, logos and other UI images are optimized.
  if (purpose === 'media' || purpose === 'post') return handleDocumentUpload(buffer, file, userId, 'image', purpose)
  const sharp = (await import('sharp')).default
  const max = purpose === 'logo' || purpose === 'avatar' ? 512 : 2048
  let out: Buffer
  try {
    out = await sharp(buffer, { limitInputPixels: 80_000_000 })
      .rotate()
      .resize({ width: max, height: max, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer()
  } catch {
    return Response.json({ error: 'الصورة تالفة أو غير مدعومة' }, { status: 400 })
  }
  const base = file.name.replace(/\.[^.]+$/, '') || 'image'
  const processed = new File([new Uint8Array(out)], `${base}.webp`, { type: 'image/webp' })
  return handleDocumentUpload(out, processed, userId, 'image', purpose)
}

async function handleDocumentUpload(
  buffer: Buffer,
  file: File,
  userId: string,
  fileType: FileType,
  purpose: string,
): Promise<Response> {
  const { storedName, path: filePath, publicUrl } = await saveFileLocally(
    buffer,
    file.name,
    file.type,
    userId,
  )

  const mediaFile = await prisma.mediaFile.create({
    data: {
      userId,
      fileType,
      mimeType: file.type,
      filename: file.name,
      storedName,
      path: filePath,
      publicUrl,
      size: buffer.length,
      purpose,
    },
  })

  return Response.json({
    type: fileType,
    url: publicUrl,
    mediaFileId: mediaFile.id,
    filename: file.name,
    purpose,
    size: buffer.length,
    format: file.type.split('/')[1] || 'bin',
  })
}

// DELETE /api/upload?id=mediaFileId
export async function DELETE(req: Request) {
  try {
    const user = await getCurrentUser()
    if (!user) return Response.json({ error: 'غير مصرح' }, { status: 401 })

    const { searchParams } = new URL(req.url)
    const id = searchParams.get('id')
    if (!id) return Response.json({ error: 'id مطلوب' }, { status: 400 })

    const del = await deleteMediaFileHard(id, user.id)
    if (!del.ok) return Response.json({ error: del.error || 'فشل الحذف' }, { status: 400 })
    return Response.json({ success: true })
  } catch (err) {
    console.error('[upload DELETE]', err)
    return Response.json({ error: 'فشل الحذف' }, { status: 500 })
  }
}
