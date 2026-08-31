import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { Prisma } from '@prisma/client'
import { getCurrentUser } from '@/lib/auth'
import { getCurrentPlanInfo } from '@/lib/actions/billing'
import { normalizeContactUrl } from '@/lib/contact'
import {
  getOrCreateProfile,
  getProfileByUserId,
  PRO_PLAN_NAME,
  type ProfileInput,
} from '@/lib/portfolio'

function isProFromPlan(name?: string): boolean {
  return name?.toLowerCase() === PRO_PLAN_NAME
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 30)
}

async function defaultUsername(user: { displayName?: string | null; email?: string | null }): Promise<string> {
  let candidate = slugify(user.displayName || user.email?.split('@')[0] || 'user') || 'user'
  if (candidate.length < 3) candidate = (candidate + 'user').slice(0, 30)
  const exists = async (u: string) => !!(await prisma.userProfile.findUnique({ where: { username: u } }))
  if (!(await exists(candidate))) return candidate
  let attempt = 0
  while (attempt < 10) {
    const withSuffix = `${candidate}-${Math.floor(1000 + Math.random() * 9000)}`
    if (!(await exists(withSuffix))) return withSuffix
    attempt++
  }
  return `${candidate}-${Math.floor(1000 + Math.random() * 9000)}${Math.floor(1000 + Math.random() * 9000)}`
}

export async function GET() {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const planInfo = await getCurrentPlanInfo().catch(() => null)
  const profile = await getOrCreateProfile(user)
  // All features unlocked for all users as requested
  return NextResponse.json({ profile, isPro: true })
}

export async function POST() {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const planInfo = await getCurrentPlanInfo().catch(() => null)
  const profile = await getOrCreateProfile(user)
  return NextResponse.json({ profile, isPro: true }, { status: 201 })
}

export async function PATCH(request: Request) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  let body: ProfileInput
  try {
    body = (await request.json()) as ProfileInput
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  try {
    // Step 1: upsert the UserProfile scalar fields
    const data: any = {}
    if (body.localized && typeof body.localized === 'object') {
      const loc = body.localized as any
      const ar = (field: string) => {
        const v = loc[field]
        if (v && typeof v === 'object') return String(v.ar ?? '')
        return String(v ?? '')
      }
      if (loc.displayName !== undefined) data.displayName = ar('displayName')
      if (loc.bio !== undefined) data.bio = ar('bio').slice(0, 2000)
      if (loc.professionalTitle !== undefined) data.professionalTitle = ar('professionalTitle').slice(0, 120)
      if (loc.location !== undefined) data.location = ar('location').slice(0, 120)
      if (loc.skills !== undefined && typeof loc.skills === 'object') {
        data.skills = (loc.skills.ar ?? []).map(String).slice(0, 50)
      }
      data.localized = loc
    }
    if (typeof body.displayName === 'string') data.displayName = body.displayName
    if (typeof body.bio === 'string') data.bio = body.bio.slice(0, 2000)
    if (typeof body.avatarUrl === 'string') data.avatarUrl = body.avatarUrl
    if (typeof body.professionalTitle === 'string') data.professionalTitle = body.professionalTitle.slice(0, 120)
    if (typeof body.location === 'string') data.location = body.location.slice(0, 120)
    if (Array.isArray(body.skills)) data.skills = body.skills.map((s) => String(s)).slice(0, 50)

    if (Array.isArray(body.experience)) {
      data.experience = body.experience.map((e) => ({
        id: e.id || '',
        jobTitle: e.jobTitle,
        company: e.company,
        location: e.location ?? '',
        startDate: e.startDate,
        endDate: e.endDate,
        current: e.current,
        description: e.description,
      }))
    }

    if (Array.isArray(body.education)) {
      data.education = body.education.map((e) => ({
        id: e.id || '',
        degree: e.degree,
        institution: e.institution,
        fieldOfStudy: e.fieldOfStudy ?? '',
        location: e.location ?? '',
        startDate: e.startDate,
        endDate: e.endDate,
        current: e.current,
        description: e.description,
      }))
    }

    if (Array.isArray(body.contactLinks)) {
      data.contactLinks = body.contactLinks
        .map((c) => ({
          label: String(c?.label ?? '').trim(),
          url: normalizeContactUrl(c),
        }))
        .filter((c) => c.url)
    }

    if (Array.isArray(body.projects)) {
      data.projects = body.projects.map((p) => ({
        id: p.id || '',
        title: p.title,
        imageUrl: p.imageUrl,
        description: p.description,
        projectLink: p.projectLink,
        tags: Array.isArray(p.tags) ? p.tags.map((t) => String(t)) : [],
        relatedContent: p.relatedContent,
      }))
    }

    if (typeof body.username === 'string') {
      const slug = slugify(body.username)
      if (slug.length >= 3 && slug.length <= 30) {
        const clash = await prisma.userProfile.findFirst({ where: { username: slug, NOT: { userId: user.id } } })
        if (!clash) data.username = slug
      }
    }

    if (body.appearance !== undefined) {
      const appearance = (body.appearance ? body.appearance : null) as unknown as Record<string, unknown> | null

      if (appearance && Array.isArray(appearance.sections)) {
        const VALID_KEYS = ['hero', 'about', 'projects', 'skills', 'experience', 'education', 'contact']
        const REQUIRED_KEYS = ['hero', 'contact']

        appearance.sections = appearance.sections
          .filter(
            (s): s is { key: string; visible: unknown } =>
              !!s &&
              typeof s === 'object' &&
              VALID_KEYS.includes((s as { key: string }).key),
          )
          .map((s) => ({
            key: s.key,
            visible: REQUIRED_KEYS.includes(s.key) ? true : Boolean((s as { visible?: unknown }).visible),
          }))
      }

      data.appearance = appearance ? appearance : Prisma.JsonNull
    }

    const profile = await prisma.userProfile.upsert({
      where: { userId: user.id },
      create: { userId: user.id, username: await defaultUsername(user), ...data },
      update: data,
    })

    // Step 2: handle nested relations in a transaction (deleteMany + createMany)
    // Only touch portfolio items when the caller explicitly manages them (Content Library).
    // Profile builder saves never include portfolioItemIds -> must NOT wipe existing items.
    const ops: Prisma.PrismaPromise<unknown>[] = []

    if (Array.isArray(body.portfolioItemIds)) {
      // Only allow references to non-deleted content the caller can access
      // (owned workspace or accepted member) — never expose private workspace content.
      const accessibleRows = await prisma.content.findMany({
        where: {
          id: { in: body.portfolioItemIds },
          deletedAt: null,
          workspace: {
            OR: [
              { ownerId: user.id },
              { members: { some: { userId: user.id, acceptedAt: { not: null } } } },
            ],
          },
        },
        select: { id: true },
      })
      const accessibleIds = new Set(accessibleRows.map((c) => c.id))
      const references = body.portfolioItemIds.filter((id) => accessibleIds.has(id))
      ops.push(
        prisma.portfolioItem.deleteMany({ where: { profileId: profile.id } }),
        prisma.portfolioItem.createMany({
          data: references.map((contentId, i) => ({ profileId: profile.id, contentId, sortOrder: i })),
        }),
      )
    }

    if (Array.isArray(body.testimonials)) {
      ops.push(
        prisma.testimonial.deleteMany({ where: { profileId: profile.id } }),
        prisma.testimonial.createMany({
          data: body.testimonials.map((t, i) => ({ profileId: profile.id, author: t.author, role: t.role ?? null, body: t.body, sortOrder: i })),
        }),
      )
    }

    if (Array.isArray(body.services)) {
      ops.push(
        prisma.service.deleteMany({ where: { profileId: profile.id } }),
        prisma.service.createMany({
          data: body.services.map((s, i) => ({ profileId: profile.id, title: s.title, description: s.description ?? null, price: s.price ?? null, sortOrder: i })),
        }),
      )
    }

    await prisma.$transaction(ops)

    const updated = await getProfileByUserId(user.id)
    return NextResponse.json({ profile: updated, isPro: true })
  } catch (err) {
    console.error('[api/profile] PATCH failed', err)
    return NextResponse.json({ error: 'Failed to save profile' }, { status: 500 })
  }
}
