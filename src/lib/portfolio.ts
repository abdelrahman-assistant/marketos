import { prisma } from '@/lib/prisma'
import { Prisma } from '@prisma/client'
import type { User } from '@prisma/client'

export const FREE_PORTFOLIO_ITEM_LIMIT = 6
export const FREE_CONTACT_LINK_LIMIT = 3
export const PRO_PLAN_NAME = 'pro'

export interface ContactLink {
  label: string
  url: string
}

export interface Appearance {
  theme?: 'minimal' | 'dark' | 'warm' | 'bold' | 'soft' | 'glass'
  accent?: string
  font?: 'inter' | 'playfair' | 'mono' | 'satoshi'
  layout?: 'stack' | 'grid' | 'sidebar'
  hideBadge?: boolean
}

export interface PortfolioItemView {
  id: string
  contentId: string
  sortOrder: number
  title: string
  caption: string
  mediaUrls: string[]
  platform: string
}

export interface TestimonialView {
  id: string
  author: string
  role: string | null
  body: string
  sortOrder: number
}

export interface ServiceView {
  id: string
  title: string
  description: string | null
  price: string | null
  sortOrder: number
}

export interface ProfileView {
  id: string
  username: string
  displayName: string | null
  bio: string | null
  avatarUrl: string | null
  skills: string[]
  contactLinks: ContactLink[]
  appearance: Appearance | null
  portfolioItems: PortfolioItemView[]
  testimonials: TestimonialView[]
  services: ServiceView[]
}

export interface ProfileInput {
  displayName?: string
  username?: string
  bio?: string
  avatarUrl?: string
  skills?: string[]
  contactLinks?: ContactLink[]
  appearance?: Appearance | null
  portfolioItemIds?: string[]
  testimonials?: Omit<TestimonialView, 'id' | 'sortOrder'>[]
  services?: Omit<ServiceView, 'id' | 'sortOrder'>[]
}

function slugify(input: string): string {
  const slug = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 30)
  return slug
}

function randomSuffix(): string {
  return Math.floor(1000 + Math.random() * 9000).toString()
}

async function generateUsername(base: string): Promise<string> {
  let candidate = slugify(base) || 'user'
  if (candidate.length < 3) candidate = (candidate + 'user').slice(0, 30)
  const exists = async (u: string) => !!(await prisma.userProfile.findUnique({ where: { username: u } }))
  if (!(await exists(candidate))) return candidate
  let attempt = 0
  while (attempt < 10) {
    const withSuffix = `${candidate}-${randomSuffix()}`
    if (!(await exists(withSuffix))) return withSuffix
    attempt++
  }
  return `${candidate}-${randomSuffix()}${randomSuffix()}`
}

function parseContactLinks(value: unknown): ContactLink[] {
  if (!Array.isArray(value)) return []
  return value
    .filter((l) => l && typeof l === 'object')
    .map((l) => ({ label: String((l as ContactLink).label ?? ''), url: String((l as ContactLink).url ?? '') }))
}

function parseAppearance(value: unknown): Appearance | null {
  if (!value || typeof value !== 'object') return null
  return value as Appearance
}

function mapProfile(row: any): ProfileView {
  return {
    id: row.id,
    username: row.username,
    displayName: row.displayName,
    bio: row.bio,
    avatarUrl: row.avatarUrl,
    skills: row.skills ?? [],
    contactLinks: parseContactLinks(row.contactLinks),
    appearance: parseAppearance(row.appearance),
    portfolioItems: (row.portfolioItems ?? [])
      .slice()
      .sort((a: any, b: any) => a.sortOrder - b.sortOrder)
      .map((pi: any) => ({
        id: pi.id,
        contentId: pi.contentId,
        sortOrder: pi.sortOrder,
        title: pi.content?.title ?? '',
        caption: pi.content?.caption ?? '',
        mediaUrls: pi.content?.mediaUrls ?? [],
        platform: pi.content?.platform ?? '',
      })),
    testimonials: (row.testimonials ?? [])
      .slice()
      .sort((a: any, b: any) => a.sortOrder - b.sortOrder)
      .map((t: any) => ({ id: t.id, author: t.author, role: t.role, body: t.body, sortOrder: t.sortOrder })),
    services: (row.services ?? [])
      .slice()
      .sort((a: any, b: any) => a.sortOrder - b.sortOrder)
      .map((s: any) => ({ id: s.id, title: s.title, description: s.description, price: s.price, sortOrder: s.sortOrder })),
  }
}

async function getProfileRow(userId: string) {
  return prisma.userProfile.findUnique({
    where: { userId },
    include: {
      portfolioItems: { include: { content: { select: { id: true, title: true, caption: true, mediaUrls: true, platform: true } } } },
      testimonials: true,
      services: true,
    },
  })
}

export async function getOrCreateProfile(user: User): Promise<ProfileView> {
  const existing = await getProfileRow(user.id)
  if (existing) return mapProfile(existing)

  const username = await generateUsername(user.displayName || user.email?.split('@')[0] || 'user')
  const created = await prisma.userProfile.create({
    data: {
      userId: user.id,
      username,
      displayName: user.displayName ?? null,
      avatarUrl: user.avatarUrl ?? null,
    },
    include: {
      portfolioItems: { include: { content: { select: { id: true, title: true, caption: true, mediaUrls: true, platform: true } } } },
      testimonials: true,
      services: true,
    },
  })
  return mapProfile(created)
}

export async function getProfileByUserId(userId: string): Promise<ProfileView | null> {
  const row = await getProfileRow(userId)
  if (!row) return null
  return mapProfile(row)
}

export async function getProfileByUsername(username: string): Promise<ProfileView | null> {
  const row = await prisma.userProfile.findUnique({
    where: { username },
    include: {
      portfolioItems: { include: { content: { select: { id: true, title: true, caption: true, mediaUrls: true, platform: true } } } },
      testimonials: true,
      services: true,
    },
  })
  if (!row) return null
  return mapProfile(row)
}

export async function listWorkspaceContent(workspaceId: string) {
  const rows = await prisma.content.findMany({
    where: { workspaceId, deletedAt: null },
    orderBy: { createdAt: 'desc' },
    select: { id: true, title: true, caption: true, mediaUrls: true, platform: true },
  })
  return rows
}

export async function upsertProfileData(userId: string, input: ProfileInput, isPro: boolean): Promise<ProfileView> {
  const data: any = {}
  if (typeof input.displayName === 'string') data.displayName = input.displayName
  if (typeof input.bio === 'string') data.bio = input.bio.slice(0, 2000)
  if (typeof input.avatarUrl === 'string') data.avatarUrl = input.avatarUrl
  if (Array.isArray(input.skills)) data.skills = input.skills.map((s) => String(s)).slice(0, 50)

  if (Array.isArray(input.contactLinks)) {
    const limit = isPro ? input.contactLinks.length : Math.min(input.contactLinks.length, FREE_CONTACT_LINK_LIMIT)
    data.contactLinks = input.contactLinks.slice(0, limit)
  }

  if (typeof input.username === 'string') {
    const slug = slugify(input.username)
    if (slug.length >= 3 && slug.length <= 30) {
      const clash = await prisma.userProfile.findFirst({ where: { username: slug, NOT: { userId } } })
      if (!clash) data.username = slug
    }
  }

  // Pro-only fields: silently ignored for Free users.
  if (isPro) {
    if (input.appearance !== undefined) data.appearance = input.appearance ? input.appearance : Prisma.JsonNull
    if (Array.isArray(input.portfolioItemIds)) {
      data.portfolioItems = {
        deleteMany: { profileId: { equals: userId } },
        create: input.portfolioItemIds.slice(0, 999).map((contentId, i) => ({ contentId, sortOrder: i })),
      }
    }
    if (Array.isArray(input.testimonials)) {
      data.testimonials = {
        deleteMany: { profileId: { equals: userId } },
        create: input.testimonials.map((t, i) => ({ author: t.author, role: t.role ?? null, body: t.body, sortOrder: i })),
      }
    }
    if (Array.isArray(input.services)) {
      data.services = {
        deleteMany: { profileId: { equals: userId } },
        create: input.services.map((s, i) => ({ title: s.title, description: s.description ?? null, price: s.price ?? null, sortOrder: i })),
      }
    }
  } else if (Array.isArray(input.portfolioItemIds)) {
    // Free users: enforce 6-item cap on portfolio items.
    const limited = input.portfolioItemIds.slice(0, FREE_PORTFOLIO_ITEM_LIMIT)
    data.portfolioItems = {
      deleteMany: { profileId: { equals: userId } },
      create: limited.map((contentId, i) => ({ contentId, sortOrder: i })),
    }
  }

  const updated = await prisma.userProfile.upsert({
    where: { userId },
    create: {
      userId,
      username: await generateUsername('user'),
      ...data,
    },
    update: data,
    include: {
      portfolioItems: { include: { content: { select: { id: true, title: true, caption: true, mediaUrls: true, platform: true } } } },
      testimonials: true,
      services: true,
    },
  })
  return mapProfile(updated)
}
