import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/lib/auth'

export async function PATCH(request: Request, { params }: { params: Promise<{ pageId: string }> }) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { pageId } = await params

  const page = await prisma.profilePage.findUnique({ where: { id: pageId }, include: { profile: true } })
  if (!page || page.profile.userId !== user.id) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const body = await request.json()
  const data: Record<string, unknown> = {}
  if (typeof body.title === 'string') data.title = body.title
  if (typeof body.slug === 'string') data.slug = body.slug.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
  if (typeof body.pageOrder === 'number') data.pageOrder = body.pageOrder
  if (typeof body.isPublished === 'boolean') data.isPublished = body.isPublished

  const updated = await prisma.profilePage.update({ where: { id: pageId }, data })
  return NextResponse.json({ page: updated })
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ pageId: string }> }) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { pageId } = await params

  const page = await prisma.profilePage.findUnique({ where: { id: pageId }, include: { profile: true } })
  if (!page || page.profile.userId !== user.id) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  await prisma.profilePage.delete({ where: { id: pageId } })
  return NextResponse.json({ ok: true })
}
