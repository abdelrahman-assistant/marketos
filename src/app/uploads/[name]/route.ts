import fs from 'fs/promises'
import path from 'path'
import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/lib/auth'
import { UPLOAD_DIR } from '@/lib/upload'
import { verifyUploadSignature } from '@/lib/upload-sign'

const TYPES: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.pdf': 'application/pdf',
  '.mp4': 'video/mp4',
}

const deny = () => new Response('Forbidden', { status: 403, headers: { 'cache-control': 'no-store' } })

/** Workspace ids a user owns or is an accepted member of. */
async function workspaceIdsOf(userId: string): Promise<Set<string>> {
  const [owned, member] = await Promise.all([
    prisma.workspace.findMany({ where: { ownerId: userId, deletedAt: null }, select: { id: true } }),
    prisma.workspaceMember.findMany({ where: { userId, acceptedAt: { not: null } }, select: { workspaceId: true } }),
  ])
  return new Set([...owned.map((w) => w.id), ...member.map((m) => m.workspaceId)])
}

async function allowed(req: Request, name: string): Promise<boolean> {
  const url = new URL(req.url)
  // 1. Short-lived signed link (public share pages).
  if (verifyUploadSignature(name, url.searchParams.get('e'), url.searchParams.get('s'))) return true
  // 2. Logged-in user: uploader, or shares a workspace with the uploader.
  const user = await getCurrentUser()
  if (!user) return false
  if (user.isAdmin) return false
  const file = await prisma.mediaFile.findFirst({ where: { storedName: name }, select: { userId: true } })
  if (!file) return false
  if (file.userId === user.id) return true
  const [mine, theirs] = await Promise.all([workspaceIdsOf(user.id), workspaceIdsOf(file.userId)])
  for (const id of mine) if (theirs.has(id)) return true
  return false
}

export async function GET(req: Request, ctx: { params: Promise<{ name: string }> }) {
  const { name } = await ctx.params
  if (!/^[A-Za-z0-9._-]+$/.test(name) || name.includes('..')) {
    return new Response('Not found', { status: 404 })
  }
  if (!(await allowed(req, name))) return deny()
  try {
    const buf = await fs.readFile(path.join(UPLOAD_DIR, name))
    const type = TYPES[path.extname(name).toLowerCase()] || 'application/octet-stream'
    const safe = type.startsWith('image/') || type === 'application/pdf' || type === 'video/mp4'
    const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get('range') ?? '')
    if (range && type === 'video/mp4') {
      const start = range[1] ? parseInt(range[1], 10) : 0
      const end = range[2] ? Math.min(parseInt(range[2], 10), buf.length - 1) : buf.length - 1
      if (start > end || start >= buf.length) return new Response('Range Not Satisfiable', { status: 416, headers: { 'content-range': `bytes */${buf.length}` } })
      return new Response(new Uint8Array(buf.subarray(start, end + 1)), {
        status: 206,
        headers: {
          'content-type': type,
          'content-range': `bytes ${start}-${end}/${buf.length}`,
          'accept-ranges': 'bytes',
          'content-length': String(end - start + 1),
          'cache-control': 'private, max-age=3600',
          'x-content-type-options': 'nosniff',
        },
      })
    }
    return new Response(new Uint8Array(buf), {
      headers: {
        'content-type': type,
        'cache-control': 'private, max-age=3600',
        'accept-ranges': 'bytes',
        'x-content-type-options': 'nosniff',
        ...(safe ? {} : { 'content-disposition': 'attachment' }),
      },
    })
  } catch {
    return new Response('Not found', { status: 404 })
  }
}
