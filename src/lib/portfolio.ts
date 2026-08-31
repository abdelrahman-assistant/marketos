import { prisma } from '@/lib/prisma'
import { Prisma } from '@prisma/client'
import type { User } from '@prisma/client'
import { normalizeContactUrl } from '@/lib/contact'

export const FREE_PORTFOLIO_ITEM_LIMIT = 999
export const FREE_CONTACT_LINK_LIMIT = 99
export const PRO_PLAN_NAME = 'pro'

export interface ContactLink {
  label: string
  url: string
}

export interface StatItem {
  number: string
  label: string
  icon?: string
}

export interface ExperienceItem {
  title: string
  company: string
  period: string
  description: string
}

export interface ProfileExperience {
  id: string
  jobTitle: string
  company: string
  location: string
  startDate: string
  endDate: string
  current: boolean
  description: string
}

export interface ProfileEducation {
  id: string
  degree: string
  institution: string
  fieldOfStudy: string
  location: string
  startDate: string
  endDate: string
  current: boolean
  description: string
}

export interface ProjectItem {
  id: string
  title: string
  imageUrl: string | null
  description: string
  projectLink: string
  tags: string[]
  relatedContent?: string[]
}

export interface Appearance {
  theme?: 'minimal' | 'dark' | 'warm' | 'bold' | 'soft' | 'glass'
  template?: 'classic-dark' | 'minimal-light' | 'arabic-pro'
  accent?: string
  accentColor?: string
  colorMode?: 'light' | 'dark'
  bgColor?: string
  textColor?: string
  cardColor?: string
  font?: 'inter' | 'playfair' | 'mono' | 'satoshi'
  layout?: 'stack' | 'grid' | 'sidebar'
  hideBadge?: boolean
  stats?: StatItem[]
  experiences?: ExperienceItem[]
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
  professionalTitle: string | null
  location: string | null
  skills: string[]
  experience: ProfileExperience[]
  education: ProfileEducation[]
  projects: ProjectItem[]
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
  professionalTitle?: string
  location?: string
  skills?: string[]
  experience?: ProfileExperience[]
  education?: ProfileEducation[]
  projects?: ProjectItem[]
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

function parseProfileExperience(value: unknown): ProfileExperience[] {
  if (!Array.isArray(value)) return []
  return value
    .filter((e) => e && typeof e === 'object')
    .map((e) => {
      const item = e as Record<string, unknown>
      return {
        id: String(item.id ?? crypto.randomUUID()),
        jobTitle: String(item.jobTitle ?? ''),
        company: String(item.company ?? ''),
        location: String(item.location ?? ''),
        startDate: String(item.startDate ?? ''),
        endDate: String(item.endDate ?? ''),
        current: Boolean(item.current ?? false),
        description: String(item.description ?? ''),
      }
    })
}

function parseProfileEducation(value: unknown): ProfileEducation[] {
  if (!Array.isArray(value)) return []
  return value
    .filter((e) => e && typeof e === 'object')
    .map((e) => {
      const item = e as Record<string, unknown>
      return {
        id: String(item.id ?? crypto.randomUUID()),
        degree: String(item.degree ?? ''),
        institution: String(item.institution ?? ''),
        fieldOfStudy: String(item.fieldOfStudy ?? ''),
        location: String(item.location ?? ''),
        startDate: String(item.startDate ?? ''),
        endDate: String(item.endDate ?? ''),
        current: Boolean(item.current ?? false),
        description: String(item.description ?? ''),
      }
    })
}

function parseProjects(value: unknown): ProjectItem[] {
  if (!Array.isArray(value)) return []
  return value
    .filter((p) => p && typeof p === 'object')
    .map((p) => {
      const item = p as Record<string, unknown>
      const tags = Array.isArray(item.tags) ? (item.tags as unknown[]).map((t) => String(t)) : []
      const relatedContent = Array.isArray(item.relatedContent)
        ? (item.relatedContent as unknown[]).map((c) => String(c))
        : undefined
      return {
        id: String(item.id ?? crypto.randomUUID()),
        title: String(item.title ?? ''),
        imageUrl: item.imageUrl ? String(item.imageUrl) : null,
        description: String(item.description ?? ''),
        projectLink: String(item.projectLink ?? ''),
        tags,
        relatedContent,
      }
    })
}

function mapProfile(row: any): ProfileView {
  return {
    id: row.id,
    username: row.username,
    displayName: row.displayName,
    bio: row.bio,
    avatarUrl: row.avatarUrl,
    professionalTitle: row.professionalTitle ?? null,
    location: row.location ?? null,
    skills: row.skills ?? [],
    experience: parseProfileExperience(row.experience),
    education: parseProfileEducation(row.education),
    projects: parseProjects(row.projects),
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

export async function upsertProfileData(userId: string, input: ProfileInput, _isPro: boolean): Promise<ProfileView> {
  const data: any = {}
  if (typeof input.displayName === 'string') data.displayName = input.displayName
  if (typeof input.bio === 'string') data.bio = input.bio.slice(0, 2000)
  if (typeof input.avatarUrl === 'string') data.avatarUrl = input.avatarUrl
  if (typeof input.professionalTitle === 'string') data.professionalTitle = input.professionalTitle.slice(0, 120)
  if (typeof input.location === 'string') data.location = input.location.slice(0, 120)
  if (Array.isArray(input.skills)) data.skills = input.skills.map((s) => String(s)).slice(0, 50)

  if (Array.isArray(input.experience)) {
    data.experience = input.experience.map((e) => ({
      id: e.id || crypto.randomUUID(),
      jobTitle: e.jobTitle,
      company: e.company,
      location: e.location ?? '',
      startDate: e.startDate,
      endDate: e.endDate,
      current: e.current,
      description: e.description,
    }))
  }

  if (Array.isArray(input.education)) {
    data.education = input.education.map((e) => ({
      id: e.id || crypto.randomUUID(),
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

  if (Array.isArray(input.contactLinks)) {
    data.contactLinks = input.contactLinks
      .map((c) => ({
        label: String(c?.label ?? '').trim(),
        url: normalizeContactUrl(c),
      }))
      .filter((c) => c.url)
  }

  if (Array.isArray(input.projects)) {
    data.projects = input.projects.map((p) => ({
      id: p.id || crypto.randomUUID(),
      title: p.title,
      imageUrl: p.imageUrl,
      description: p.description,
      projectLink: p.projectLink,
      tags: Array.isArray(p.tags) ? p.tags.map((t) => String(t)) : [],
      relatedContent: p.relatedContent,
    }))
  }

  if (typeof input.username === 'string') {
    const slug = slugify(input.username)
    if (slug.length >= 3 && slug.length <= 30) {
      const clash = await prisma.userProfile.findFirst({ where: { username: slug, NOT: { userId } } })
      if (!clash) data.username = slug
    }
  }

  if (input.appearance !== undefined) data.appearance = input.appearance ? input.appearance : Prisma.JsonNull

  if (Array.isArray(input.portfolioItemIds)) {
    data.portfolioItems = {
      deleteMany: { profileId: { equals: userId } },
      create: input.portfolioItemIds.map((contentId, i) => ({ contentId, sortOrder: i })),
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
