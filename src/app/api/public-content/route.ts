import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function POST(request: Request) {
  const { slug, start, end } = await request.json()

  if (!slug || !start || !end) {
    return NextResponse.json({ error: 'Missing parameters' }, { status: 400 })
  }

  const link = await prisma.sharedLink.findFirst({
    where: { slug, isActive: true },
    select: { workspaceId: true },
  })

  if (!link) {
    return NextResponse.json({ error: 'Invalid or disabled share link' }, { status: 403 })
  }

  const rows = await prisma.content.findMany({
    where: {
      workspaceId: link.workspaceId,
      deletedAt: null,
      plannedAt: { gte: new Date(start), lt: new Date(end) },
    },
    orderBy: { plannedAt: 'asc' },
    select: {
      id: true,
      title: true,
      caption: true,
      platform: true,
      platforms: true,
      mediaUrls: true,
      plannedAt: true,
      scheduledAt: true,
      publishedAt: true,
      status: true,
      createdAt: true,
      updatedAt: true,
    },
  })

  const data = rows.map((c) => ({
    id: c.id,
    title: c.title,
    caption: c.caption,
    platform: c.platform,
    platforms: c.platforms,
    media_urls: c.mediaUrls,
    planned_at: c.plannedAt ? c.plannedAt.toISOString() : null,
    scheduled_at: c.scheduledAt ? c.scheduledAt.toISOString() : null,
    published_at: c.publishedAt ? c.publishedAt.toISOString() : null,
    status: c.status,
    created_at: c.createdAt.toISOString(),
    updated_at: c.updatedAt.toISOString(),
  }))

  return NextResponse.json(data)
}
