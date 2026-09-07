import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/lib/auth'
import { getOrCreateProfile } from '@/lib/portfolio'

export async function GET() {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const profile = await getOrCreateProfile(user)
  const projects = await prisma.projectPage.findMany({
    where: { profileId: profile.id },
    orderBy: { sortOrder: 'asc' },
  })
  return NextResponse.json({ projects })
}

export async function POST(request: Request) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const profile = await getOrCreateProfile(user)

  const body = await request.json()
  const title = String(body.title ?? 'Untitled')
  let slug = title.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60)

  // Ensure unique slug
  const existing = await prisma.projectPage.findUnique({ where: { profileId_slug: { profileId: profile.id, slug } } })
  if (existing) slug = `${slug}-${Date.now()}`

  const project = await prisma.projectPage.create({
    data: {
      profileId: profile.id,
      title,
      slug,
      description: body.description ?? null,
      coverImage: body.coverImage ?? null,
      projectUrl: body.projectUrl ?? null,
      tags: Array.isArray(body.tags) ? body.tags : [],
      sortOrder: body.sortOrder ?? 0,
    },
  })

  return NextResponse.json({ project }, { status: 201 })
}
