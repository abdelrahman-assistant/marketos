import fs from 'fs/promises'
import path from 'path'
import { UPLOAD_DIR } from '@/lib/upload'

const TYPES: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.pdf': 'application/pdf',
}

export async function GET(_req: Request, ctx: { params: Promise<{ name: string }> }) {
  const { name } = await ctx.params
  if (!/^[A-Za-z0-9._-]+$/.test(name) || name.includes('..')) {
    return new Response('Not found', { status: 404 })
  }
  try {
    const buf = await fs.readFile(path.join(UPLOAD_DIR, name))
    const type = TYPES[path.extname(name).toLowerCase()] || 'application/octet-stream'
    const safe = type.startsWith('image/') || type === 'application/pdf'
    return new Response(new Uint8Array(buf), {
      headers: {
        'content-type': type,
        'cache-control': 'public, max-age=31536000, immutable',
        'x-content-type-options': 'nosniff',
        ...(safe ? {} : { 'content-disposition': 'attachment' }),
      },
    })
  } catch {
    return new Response('Not found', { status: 404 })
  }
}
