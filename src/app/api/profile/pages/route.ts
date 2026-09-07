import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/lib/auth'
import { getOrCreateProfile } from '@/lib/portfolio'

// GET /api/profile/pages — list all pages with sections
export async function GET() {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const profile = await getOrCreateProfile(user)
  const pages = await prisma.profilePage.findMany({
    where: { profileId: profile.id },
    include: { sections: { orderBy: { sectionOrder: 'asc' } } },
    orderBy: { pageOrder: 'asc' },
  })
  return NextResponse.json({ pages })
}

// POST /api/profile/pages — create pages from onboarding or add a single page
export async function POST(request: Request) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const profile = await getOrCreateProfile(user)

  let body: any
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  // Single page creation
  if (typeof body.title === 'string' && body.title.trim()) {
    const title = body.title.trim()
    let slug = (body.slug ? String(body.slug) : title)
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
    if (!slug) slug = `page-${Date.now().toString().slice(-4)}`

    // Check slug uniqueness within profile
    const existing = await prisma.profilePage.findUnique({
      where: { profileId_slug: { profileId: profile.id, slug } },
    })
    if (existing) slug = `${slug}-${Date.now().toString().slice(-4)}`

    const maxOrder = await prisma.profilePage.aggregate({
      where: { profileId: profile.id },
      _max: { pageOrder: true },
    })
    const nextOrder = (maxOrder._max.pageOrder ?? -1) + 1

    const page = await prisma.profilePage.create({
      data: {
        profileId: profile.id,
        title,
        slug,
        pageOrder: nextOrder,
        sections: {
          create: [
            {
              sectionType: 'about',
              sectionOrder: 0,
              content: { content: '' },
            },
          ],
        },
      },
      include: { sections: { orderBy: { sectionOrder: 'asc' } } },
    })

    return NextResponse.json({ page }, { status: 201 })
  }

  const { type, selectedPages } = body
  if (!Array.isArray(selectedPages) || selectedPages.length === 0) {
    return NextResponse.json({ error: 'selectedPages or title required' }, { status: 400 })
  }

  // Ensure home and contact are always included
  const pages = Array.from(new Set(['home', 'contact', ...selectedPages]))

  const PAGE_DEFAULTS: Record<string, { title: string; sections: Array<{ sectionType: string; content: Record<string, unknown> }> }> = {
    home: {
      title: 'Home',
      sections: type === 'company'
        ? [
            { sectionType: 'hero', content: {} },
            { sectionType: 'services', content: { services: [] } },
            { sectionType: 'stats', content: { stats: [] } },
          ]
        : [
            { sectionType: 'hero', content: { displayName: '', professionalTitle: '', bio: '' } },
            { sectionType: 'skills', content: { skills: [] } },
            { sectionType: 'projects_grid', content: { title: 'أعمالي' } },
          ],
    },
    about: { title: 'About', sections: [{ sectionType: 'about', content: {} }] },
    projects: { title: 'Projects', sections: [{ sectionType: 'projects_grid', content: {} }] },
    services: { title: 'Services', sections: [{ sectionType: 'services', content: { services: [] } }] },
    team: { title: 'Team', sections: [{ sectionType: 'team', content: { members: [] } }] },
    contact: { title: 'Contact', sections: [{ sectionType: 'contact', content: {} }] },
  }

  const created = await prisma.$transaction(
    pages.map((slug, i) => {
      const def = PAGE_DEFAULTS[slug] ?? { title: slug, sections: [{ sectionType: 'custom', content: {} }] }
      return prisma.profilePage.create({
        data: {
          profileId: profile.id,
          title: def.title,
          slug,
          pageOrder: i,
          sections: {
            create: def.sections.map((s, j) => ({
              sectionType: s.sectionType,
              sectionOrder: j,
              content: s.content as any,
            })),
          },
        },
        include: { sections: { orderBy: { sectionOrder: 'asc' } } },
      })
    }),
  )

  return NextResponse.json({ pages: created }, { status: 201 })
}

// PATCH /api/profile/pages — batch reorder pages
export async function PATCH(request: Request) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const profile = await getOrCreateProfile(user)

  let body: any
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  if (Array.isArray(body.pages)) {
    await prisma.$transaction(
      body.pages.map((p: { id: string; pageOrder: number }) =>
        prisma.profilePage.updateMany({
          where: { id: p.id, profileId: profile.id },
          data: { pageOrder: p.pageOrder },
        }),
      ),
    )
    return NextResponse.json({ ok: true })
  }

  return NextResponse.json({ error: 'Invalid payload' }, { status: 400 })
}

