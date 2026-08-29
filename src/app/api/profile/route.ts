import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { Prisma } from '@prisma/client'
import { getCurrentUser } from '@/lib/auth'
import { getCurrentPlanInfo } from '@/lib/actions/billing'
import {
  getOrCreateProfile,
  getProfileByUserId,
  FREE_PORTFOLIO_ITEM_LIMIT,
  FREE_CONTACT_LINK_LIMIT,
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
  return NextResponse.json({ profile, isPro: isProFromPlan(planInfo?.plan?.name) })
}

export async function POST() {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const planInfo = await getCurrentPlanInfo().catch(() => null)
  const profile = await getOrCreateProfile(user)
  return NextResponse.json({ profile, isPro: isProFromPlan(planInfo?.plan?.name) }, { status: 201 })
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

  const planInfo = await getCurrentPlanInfo().catch(() => null)
  const isPro = isProFromPlan(planInfo?.plan?.name)

  try {
    // Step 1: upsert the UserProfile scalar fields only (no nested relations).
    const data: any = {}
    if (typeof body.displayName === 'string') data.displayName = body.displayName
    if (typeof body.bio === 'string') data.bio = body.bio.slice(0, 2000)
    if (typeof body.avatarUrl === 'string') data.avatarUrl = body.avatarUrl
    if (Array.isArray(body.skills)) data.skills = body.skills.map((s) => String(s)).slice(0, 50)

    if (Array.isArray(body.contactLinks)) {
      const limit = isPro ? body.contactLinks.length : Math.min(body.contactLinks.length, FREE_CONTACT_LINK_LIMIT)
      data.contactLinks = body.contactLinks.slice(0, limit)
    }

    if (typeof body.username === 'string') {
      const slug = slugify(body.username)
      if (slug.length >= 3 && slug.length <= 30) {
        const clash = await prisma.userProfile.findFirst({ where: { username: slug, NOT: { userId: user.id } } })
        if (!clash) data.username = slug
      }
    }

    if (isPro && body.appearance !== undefined) {
      data.appearance = body.appearance ? body.appearance : Prisma.JsonNull
    }

    const profile = await prisma.userProfile.upsert({
      where: { userId: user.id },
      create: { userId: user.id, username: await defaultUsername(user), ...data },
      update: data,
    })

    // Step 2: handle nested relations in a transaction (deleteMany + createMany),
    // which is valid — unlike deleteMany inside a create block.
    const portfolioIds = Array.isArray(body.portfolioItemIds)
      ? body.portfolioItemIds.slice(0, isPro ? body.portfolioItemIds.length : FREE_PORTFOLIO_ITEM_LIMIT)
      : []

    const ops: Prisma.PrismaPromise<unknown>[] = [
      prisma.portfolioItem.deleteMany({ where: { profileId: profile.id } }),
      prisma.portfolioItem.createMany({
        data: portfolioIds.map((contentId, i) => ({ profileId: profile.id, contentId, sortOrder: i })),
      }),
    ]

    if (isPro && Array.isArray(body.testimonials)) {
      ops.push(
        prisma.testimonial.deleteMany({ where: { profileId: profile.id } }),
        prisma.testimonial.createMany({
          data: body.testimonials.map((t, i) => ({ profileId: profile.id, author: t.author, role: t.role ?? null, body: t.body, sortOrder: i })),
        }),
      )
    }

    if (isPro && Array.isArray(body.services)) {
      ops.push(
        prisma.service.deleteMany({ where: { profileId: profile.id } }),
        prisma.service.createMany({
          data: body.services.map((s, i) => ({ profileId: profile.id, title: s.title, description: s.description ?? null, price: s.price ?? null, sortOrder: i })),
        }),
      )
    }

    await prisma.$transaction(ops)

    const updated = await getProfileByUserId(user.id)
    return NextResponse.json({ profile: updated, isPro })
  } catch (err) {
    console.error('[api/profile] PATCH failed', err)
    return NextResponse.json({ error: 'Failed to save profile' }, { status: 500 })
  }
}
