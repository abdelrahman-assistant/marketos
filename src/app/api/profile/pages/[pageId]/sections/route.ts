import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/lib/auth'

export async function POST(request: Request, { params }: { params: Promise<{ pageId: string }> }) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { pageId } = await params

  const page = await prisma.profilePage.findUnique({ where: { id: pageId }, include: { profile: true } })
  if (!page || page.profile.userId !== user.id) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const body = await request.json()
  const maxOrder = await prisma.pageSection.aggregate({ where: { pageId }, _max: { sectionOrder: true } })
  const nextOrder = (maxOrder._max.sectionOrder ?? -1) + 1

  const section = await prisma.pageSection.create({
    data: {
      pageId,
      sectionType: body.sectionType,
      sectionOrder: body.sectionOrder ?? nextOrder,
      content: body.content ?? {},
      settings: body.settings ?? null,
    },
  })

  return NextResponse.json({ section }, { status: 201 })
}

export async function PATCH(request: Request, { params }: { params: Promise<{ pageId: string }> }) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { pageId } = await params

  const page = await prisma.profilePage.findUnique({ where: { id: pageId }, include: { profile: true } })
  if (!page || page.profile.userId !== user.id) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const body = await request.json()
  if (Array.isArray(body.sections)) {
    await prisma.$transaction(
      body.sections.map((s: { id: string; sectionOrder: number }) =>
        prisma.pageSection.update({ where: { id: s.id }, data: { sectionOrder: s.sectionOrder } })
      ),
    )
  }
  return NextResponse.json({ ok: true })
}
