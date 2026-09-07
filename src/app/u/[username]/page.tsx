import { notFound } from 'next/navigation'
import { cookies } from 'next/headers'
import { prisma } from '@/lib/prisma'
import { PasswordGate } from './PasswordGate'
import { normalizeContactUrl } from '@/lib/contact'
import type { TemplateProps } from './templates/types'
import ClassicDarkTemplate from './templates/ClassicDark'

export const dynamic = 'force-dynamic'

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
      pages: {
        include: { sections: { orderBy: { sectionOrder: 'asc' } } },
        orderBy: { pageOrder: 'asc' },
      },
      projectPages: { orderBy: { sortOrder: 'asc' } },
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

  const activeSub = profileRow.user?.subscriptions?.[0]
  const isPro = activeSub?.plan?.name?.toLowerCase() === 'pro'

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

  const testimonials = profileRow.testimonials || []
  const services = profileRow.services || []
  const skills = profileRow.skills || []

  const defaultLanguage: 'ar' | 'en' = (appearance.defaultLanguage as 'ar' | 'en') || 'ar'
  const defaultTheme: 'light' | 'dark' = (appearance.publicTheme as 'light' | 'dark') || 'dark'

  const rawLang = typeof sp?.lang === 'string' ? sp.lang : undefined
  const rawTheme = typeof sp?.theme === 'string' ? sp.theme : undefined
  const lang = rawLang === 'en' || rawLang === 'ar' ? rawLang : defaultLanguage
  const theme = rawTheme === 'light' || rawTheme === 'dark' ? rawTheme : defaultTheme

  const pages = (profileRow as any).pages || []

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
      portfolioItems: [],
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
      publicTheme: theme,
      lightPrimary: appearance.lightPrimary,
      lightBg: appearance.lightBg,
      lightSurface: appearance.lightSurface,
      lightCard: appearance.lightCard,
      lightText: appearance.lightText,
      lightMuted: appearance.lightMuted,
      darkPrimary: appearance.darkPrimary,
      darkBg: appearance.darkBg,
      darkSurface: appearance.darkSurface,
      darkCard: appearance.darkCard,
      darkText: appearance.darkText,
      darkMuted: appearance.darkMuted,
    },
    isPro,
    visibleSections: [],
    lang,
    theme,
  }

  return <ClassicDarkTemplate {...templateProps} pages={pages} currentPage={pages[0] ?? null} />
}
