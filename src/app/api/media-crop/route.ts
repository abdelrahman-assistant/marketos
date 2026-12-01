import { readFile } from 'fs/promises'
import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/lib/auth'
import { ipAllowed, clientIpFrom } from '@/lib/action-rate-limit'

/** Per-platform crop presets. Output is a lossless PNG unless the source is a JPEG (then JPEG q95, 4:4:4). */
const CROP_PRESETS: Record<string, { w: number; h: number; label: string }> = {
  ig_feed: { w: 1080, h: 1350, label: 'Instagram feed 4:5' },
  square: { w: 1080, h: 1080, label: 'Square 1:1' },
  story: { w: 1080, h: 1920, label: 'Story / Reel 9:16' },
  landscape: { w: 1200, h: 675, label: 'Landscape 16:9 (X, LinkedIn, Facebook)' },
  link: { w: 1200, h: 628, label: 'Link card 1.91:1' },
}

// GET /api/media-crop?id=<mediaFileId>&preset=ig_feed&fx=0.5&fy=0.5
export async function GET(req: Request) {
  const user = await getCurrentUser()
  if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 })
  if (!ipAllowed('crop-user', user.id, 60, 10 * 60 * 1000) || !ipAllowed('crop-ip', clientIpFrom((n) => req.headers.get(n)), 120, 10 * 60 * 1000)) {
    return Response.json({ error: 'Too many requests' }, { status: 429 })
  }
  const { searchParams } = new URL(req.url)
  const id = searchParams.get('id') || ''
  const preset = CROP_PRESETS[searchParams.get('preset') || '']
  if (!id || !preset) return Response.json({ error: 'id and a valid preset are required' }, { status: 400 })
  const fx = Math.min(1, Math.max(0, Number(searchParams.get('fx') ?? 0.5)))
  const fy = Math.min(1, Math.max(0, Number(searchParams.get('fy') ?? 0.5)))

  const file = await prisma.mediaFile.findUnique({ where: { id } })
  if (!file || file.fileType !== 'image' || !file.path) return Response.json({ error: 'Image not found' }, { status: 404 })
  if (file.mimeType === 'image/gif') return Response.json({ error: 'Animated GIFs cannot be cropped' }, { status: 400 })

  const sharp = (await import('sharp')).default
  const src = await readFile(file.path)
  const meta = await sharp(src).metadata()
  const sw = meta.width ?? 0
  const sh = meta.height ?? 0
  if (!sw || !sh) return Response.json({ error: 'Unreadable image' }, { status: 400 })
  // Crop to the target aspect ratio from the original pixels first, then scale down only if larger than the preset.
  const target = preset.w / preset.h
  let cw = sw
  let ch = sh
  if (sw / sh > target) cw = Math.round(sh * target)
  else ch = Math.round(sw / target)
  const left = Math.round((sw - cw) * fx)
  const top = Math.round((sh - ch) * fy)
  let pipe = sharp(src).rotate().extract({ left, top, width: cw, height: ch })
  if (cw > preset.w) pipe = pipe.resize({ width: preset.w, height: preset.h, kernel: 'lanczos3' })
  const jpeg = file.mimeType === 'image/jpeg'
  const out = await (jpeg ? pipe.jpeg({ quality: 95, chromaSubsampling: '4:4:4' }) : pipe.png({ compressionLevel: 9 })).toBuffer()
  const base = file.filename.replace(/\.[^.]+$/, '') || 'image'
  const ext = jpeg ? 'jpg' : 'png'
  return new Response(new Uint8Array(out), {
    headers: {
      'Content-Type': jpeg ? 'image/jpeg' : 'image/png',
      'Content-Disposition': `attachment; filename="${base.replace(/[^\w.-]+/g, '_')}-${searchParams.get('preset')}.${ext}"`,
      'Cache-Control': 'private, max-age=300',
    },
  })
}
