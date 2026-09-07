import { notFound } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { normalizeContactUrl } from '@/lib/contact'
import type { TemplateProps } from '../templates/types'
import ClassicDarkTemplate from '../templates/ClassicDark'

export const dynamic = 'force-dynamic'

export default async function PublicPageSlug({
  params,
}: {
  params: Promise<{ username: string; pageSlug: string }>
}) {
  const { username, pageSlug } = await params
  const cleanUsername = username.toLowerCase().trim()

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

  if (!profileRow) return notFound()

  const appearance = (profileRow.appearance as Record<string, any>) || {}
  if (appearance.isPublic === false) return notFound()

  const passwordHash = appearance.passwordHash as string | undefined
  if (passwordHash) {
    const { cookies } = await import('next/headers')
    const cookieStore = await cookies()
    const unlocked = cookieStore.get(`portfolio_unlocked_${cleanUsername}`)?.value === '1'
    if (!unlocked) {
      const { PasswordGate } = await import('../PasswordGate')
      return <PasswordGate username={cleanUsername} accentColor={appearance.accent || '#38bdf8'} />
    }
  }

  const pages = (profileRow as any).pages || []
  const currentPage = pages.find((p: any) => p.slug === pageSlug)
  if (!currentPage) return notFound()

  const activeSub = profileRow.user?.subscriptions?.[0]
  const isPro = activeSub?.plan?.name?.toLowerCase() === 'pro'
  const skills = profileRow.skills || []
  const testimonials = profileRow.testimonials || []
  const services = profileRow.services || []

  const defaultLanguage: 'ar' | 'en' = (appearance.defaultLanguage as 'ar' | 'en') || 'ar'
  const defaultTheme: 'light' | 'dark' = (appearance.publicTheme as 'light' | 'dark') || 'dark'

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
      accentColor: appearance.accentColor ?? appearance.accent ?? '#6366f1',
      hideBadge: appearance.hideBadge === true,
      sections: Array.isArray(appearance.sections) ? appearance.sections : [],
      font: appearance.font,
      defaultLanguage,
      publicTheme: defaultTheme,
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
    lang: defaultLanguage,
    theme: defaultTheme,
  }

  return <ClassicDarkTemplate {...templateProps} pages={pages} currentPage={currentPage} />
}
