import { notFound } from 'next/navigation'
import Link from 'next/link'
import type { Metadata } from 'next'
import { getShareLinkBySlug, getPublicContent, getPublicWorkspaceBrand } from '@/lib/actions/shared-links'
import { PublicCalendarClient } from './PublicCalendarClient'
import { getPlatformName } from '@/lib/platform'

const INDUSTRY_COLORS: Record<string, string> = {
  technology: '#6366f1',
  healthcare: '#0891b2',
  education: '#7c3aed',
  ecommerce: '#d97706',
  finance: '#059669',
  retail: '#dc2626',
  hospitality: '#db2777',
  real_estate: '#2563eb',
  media: '#9333ea',
}
const DEFAULT_BRAND_COLOR = '#B88A5E'

function brandColor(industry?: string | null) {
  return industry ? INDUSTRY_COLORS[industry.toLowerCase()] || DEFAULT_BRAND_COLOR : DEFAULT_BRAND_COLOR
}

interface Props {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const link = await getShareLinkBySlug(slug)

  if (!link) {
    return { title: 'Calendar not found' }
  }

  const workspaceName = link.workspaces?.name || 'Content Calendar'
  const brand = await getPublicWorkspaceBrand(link.workspace_id)
  const platformName = await getPlatformName()
  const displayName = brand?.brand_name || workspaceName
  const title = `${displayName} Content Calendar`
  const description = `View the content calendar for ${workspaceName}. Schedule, manage, and publish social media content with ${platformName}.`
  const url = `${process.env.NEXT_PUBLIC_APP_URL || 'https://marketos.com'}/share/${slug}`
  const ogImages = brand?.logo_url
    ? [{ url: brand.logo_url, width: 200, height: 200, alt: displayName }]
    : undefined
  const twImages = brand?.logo_url ? [brand.logo_url] : undefined

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url,
      type: 'website',
      siteName: platformName,
      images: ogImages,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: twImages,
    },
    alternates: { canonical: url },
  }
}

export default async function PublicCalendarPage({ params }: Props) {
  const { slug } = await params
  const link = await getShareLinkBySlug(slug)

  if (!link) {
    notFound()
  }

  const now = new Date()
  const monthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString()
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 2, 1).toISOString()
  const [initialContent, brand] = await Promise.all([
    getPublicContent(link.workspace_id, monthStart, monthEnd),
    getPublicWorkspaceBrand(link.workspace_id),
  ])

  const workspaceName = link.workspaces?.name || 'Content Calendar'
  const displayName = brand?.brand_name || workspaceName
  const platformName = await getPlatformName()
  const colors = { primary: brandColor(brand?.industry) }
  const refParam = `?ref=${link.workspace_id}`
  const canonicalUrl = `${process.env.NEXT_PUBLIC_APP_URL || 'https://marketos.com'}/share/${slug}`

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: `${displayName} Content Calendar`,
    description: `View the content calendar for ${workspaceName}. Schedule, manage, and publish social media content with ${platformName}.`,
    publisher: {
      '@type': 'Organization',
      name: platformName,
      url: 'https://marketos.com',
    },
    url: canonicalUrl,
  }

  return (
    <div className="min-h-screen" style={{ '--brand-primary': colors.primary } as React.CSSProperties}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <header className="border-b border-[var(--color-border)]" style={{ backgroundColor: colors.primary }}>
        <div className="mx-auto max-w-6xl px-4 py-4 sm:px-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {brand?.logo_url ? (
              <img
                src={brand.logo_url}
                alt={displayName}
                className="h-8 w-8 rounded-[var(--radius-sm)] object-cover"
              />
            ) : (
              <div className="h-8 w-8 rounded-[var(--radius-sm)] flex items-center justify-center text-white text-sm font-bold" style={{ backgroundColor: colors.primary }}>
                {displayName.charAt(0)}
              </div>
            )}
            <div>
              <h1 className="text-lg font-bold text-white truncate max-w-[240px] sm:max-w-sm">
                {displayName}
              </h1>
              <p className="text-xs text-white/70">
                Content Calendar
              </p>
            </div>
          </div>
          <Link
            href={`/register${refParam}`}
            className="inline-flex items-center gap-1.5 rounded-[var(--radius-md)] px-4 py-2 text-sm font-medium text-white transition-colors"
            style={{ backgroundColor: colors.primary }}
          >
            Start for free
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <PublicCalendarClient slug={slug} initialContent={initialContent} />
      </main>

      <footer className="border-t border-[var(--color-border)] py-8 text-center">
        <p className="text-xs text-[var(--color-text-muted)] mb-3">
          Powered by{' '}
          <Link
            href={`/register${refParam}`}
            className="font-medium hover:underline"
            style={{ color: colors.primary }}
          >
            {platformName}
          </Link>
        </p>
        <Link
          href={`/register${refParam}`}
          className="inline-flex items-center gap-1.5 rounded-[var(--radius-md)] px-5 py-2.5 text-sm font-medium text-white transition-colors"
          style={{ backgroundColor: colors.primary }}
        >
          Create your own marketing workspace
        </Link>
      </footer>
    </div>
  )
}
