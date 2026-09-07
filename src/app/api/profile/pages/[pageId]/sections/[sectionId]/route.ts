import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/lib/auth'

export async function PATCH(request: Request, { params }: { params: Promise<{ pageId: string; sectionId: string }> }) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { pageId, sectionId } = await params

  const page = await prisma.profilePage.findUnique({ where: { id: pageId }, include: { profile: true } })
  if (!page || page.profile.userId !== user.id) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const body = await request.json()
  const data: Record<string, unknown> = {}
  if (body.content !== undefined) data.content = body.content
  if (body.settings !== undefined) data.settings = body.settings
  if (typeof body.sectionOrder === 'number') data.sectionOrder = body.sectionOrder

  const section = await prisma.pageSection.update({ where: { id: sectionId }, data })
  return NextResponse.json({ section })
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ pageId: string; sectionId: string }> }) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { pageId, sectionId } = await params

  const page = await prisma.profilePage.findUnique({ where: { id: pageId }, include: { profile: true } })
  if (!page || page.profile.userId !== user.id) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  await prisma.pageSection.delete({ where: { id: sectionId } })
  return NextResponse.json({ ok: true })
}
