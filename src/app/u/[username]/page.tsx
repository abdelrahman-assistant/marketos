import { notFound } from 'next/navigation'
import { cookies } from 'next/headers'
import { prisma } from '@/lib/prisma'
import { PasswordGate } from './PasswordGate'
import { normalizeContactUrl } from '@/lib/contact'
import type { TemplateProps } from './templates/types'
import ClassicDarkTemplate from './templates/ClassicDark'
import MinimalLightTemplate from './templates/MinimalLight'
import ArabicProTemplate from './templates/ArabicPro'

export const dynamic = 'force-dynamic'

type TemplateKey = 'classic-dark' | 'minimal-light' | 'arabic-pro'

export default async function PublicProfilePage({
  params,
  searchParams,
}: {
  params: Promise<{ username: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const { username } = await params
  const sp = await searchParams
  const cleanUsername = (username || '').toLowerCase().trim()

  const profileRow = await prisma.userProfile.findUnique({
    where: { username: cleanUsername },
    include: {
      user: {
        select: {
          id: true,
          subscriptions: {
            where: { status: 'active', deletedAt: null },
            include: { plan: true },
            orderBy: { startedAt: 'desc' },
            take: 1,
          },
        },
      },
      portfolioItems: {
        orderBy: { sortOrder: 'asc' },
        include: {
          content: {
            select: {
              id: true,
              title: true,
              caption: true,
              mediaUrls: true,
              platform: true,
              deletedAt: true,
            },
          },
        },
      },
      testimonials: { orderBy: { sortOrder: 'asc' } },
      services: { orderBy: { sortOrder: 'asc' } },
    },
  })

  if (!profileRow) {
    return notFound()
  }

  const appearance = (profileRow.appearance as Record<string, any>) || {}
  const isPublic = appearance.isPublic !== false

  if (!isPublic) {
    return notFound()
  }

  // Check Pro plan status
  const activeSub = profileRow.user?.subscriptions?.[0]
  const isPro = activeSub?.plan?.name?.toLowerCase() === 'pro'

  // Check password protection
  const passwordHash = appearance.passwordHash as string | undefined
  if (passwordHash) {
    const cookieStore = await cookies()
    const unlocked = cookieStore.get(`portfolio_unlocked_${cleanUsername}`)?.value === '1'
    if (!unlocked) {
      return <PasswordGate username={cleanUsername} accentColor={appearance.accent || '#38bdf8'} />
    }
  }

  const accentColor = appearance.accent || '#6366f1'
  const accentValue = appearance.accentColor ?? accentColor
  const contactLinks = (profileRow.contactLinks as Array<{ label?: string; url?: string }>) || []
  const safeContacts = contactLinks
    .filter((c) => c && typeof c === 'object')
    .map((c) => ({ label: c.label ?? '', url: normalizeContactUrl(c) }))
    .filter((c) => c.url)

  const portfolioItems = (profileRow.portfolioItems || []).filter(
    (item: any) => item.content && item.content.deletedAt == null,
  )
  const testimonials = profileRow.testimonials || []
  const services = profileRow.services || []
  const skills = profileRow.skills || []

  const DEFAULT_SECTION_ORDER = [
    'hero',
    'about',
    'skills',
    'projects',
    'experience',
    'education',
    'testimonials',
    'services',
    'contact',
  ]

  const savedSections = Array.isArray(appearance.sections)
    ? (appearance.sections as Array<{ key?: unknown; visible?: unknown }>)
        .filter(
          (s) =>
            !!s && typeof s === 'object' && typeof s.key === 'string' && s.visible === true,
        )
        .map((s) => s.key as string)
    : null

  const visibleSections: string[] = savedSections
    ? [
        'hero',
        ...savedSections.filter((k) => k !== 'hero' && k !== 'contact'),
        'contact',
        ...(testimonials.length > 0 && !savedSections.includes('testimonials') ? ['testimonials'] : []),
        ...(services.length > 0 && !savedSections.includes('services') ? ['services'] : []),
      ]
    : DEFAULT_SECTION_ORDER

  const template: TemplateKey = (appearance.template as TemplateKey) || 'classic-dark'

  const rawLang = typeof sp?.lang === 'string' ? sp.lang : undefined
  const rawTheme = typeof sp?.theme === 'string' ? sp.theme : undefined
  const defaultLanguage: 'ar' | 'en' =
    rawLang === 'en' || rawLang === 'ar' ? rawLang : (appearance.defaultLanguage as 'ar' | 'en') || 'ar'
  const defaultTheme: 'light' | 'dark' =
    rawTheme === 'light' || rawTheme === 'dark' ? rawTheme : (appearance.publicTheme as 'light' | 'dark') || 'dark'

  const templateProps: TemplateProps = {
    profile: {
      displayName: profileRow.displayName,
      professionalTitle: profileRow.professionalTitle,
      bio: profileRow.bio,
      avatarUrl: profileRow.avatarUrl,
      username: profileRow.username,
      location: profileRow.location,
      skills,
      experience: profileRow.experience,
      education: profileRow.education,
      projects: profileRow.projects,
      contactLinks: profileRow.contactLinks,
      portfolioItems,
      testimonials,
      services,
      localized: profileRow.localized,
    },
    appearance: {
      accentColor: accentValue,
      hideBadge: appearance.hideBadge === true,
      sections: Array.isArray(appearance.sections) ? appearance.sections : [],
      font: appearance.font,
      defaultLanguage,
      publicTheme: defaultTheme,
    },
    isPro,
    visibleSections,
    lang: defaultLanguage,
    theme: defaultTheme,
  }

  switch (template) {
    case 'minimal-light':
      return <MinimalLightTemplate {...templateProps} />
    case 'arabic-pro':
      return <ArabicProTemplate {...templateProps} />
    case 'classic-dark':
    default:
      return <ClassicDarkTemplate {...templateProps} />
  }
}
