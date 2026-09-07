import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/lib/auth'

export async function PATCH(request: Request, { params }: { params: Promise<{ projectId: string }> }) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { projectId } = await params

  const project = await prisma.projectPage.findUnique({ where: { id: projectId }, include: { profile: true } })
  if (!project || project.profile.userId !== user.id) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const body = await request.json()
  const data: Record<string, unknown> = {}
  if (typeof body.title === 'string') data.title = body.title
  if (typeof body.slug === 'string') data.slug = body.slug
  if (body.description !== undefined) data.description = body.description
  if (body.coverImage !== undefined) data.coverImage = body.coverImage
  if (body.projectUrl !== undefined) data.projectUrl = body.projectUrl
  if (Array.isArray(body.tags)) data.tags = body.tags
  if (Array.isArray(body.gallery)) data.gallery = body.gallery
  if (body.content !== undefined) data.content = body.content
  if (typeof body.isPublished === 'boolean') data.isPublished = body.isPublished
  if (typeof body.sortOrder === 'number') data.sortOrder = body.sortOrder

  const updated = await prisma.projectPage.update({ where: { id: projectId }, data })
  return NextResponse.json({ project: updated })
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ projectId: string }> }) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { projectId } = await params

  const project = await prisma.projectPage.findUnique({ where: { id: projectId }, include: { profile: true } })
  if (!project || project.profile.userId !== user.id) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  await prisma.projectPage.delete({ where: { id: projectId } })
  return NextResponse.json({ ok: true })
}
