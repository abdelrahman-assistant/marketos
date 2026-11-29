import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getShareLinkBySlug, getPublicContent, getPublicWorkspaceBrand } from '@/lib/actions/shared-links'
import { getAppUrl } from '@/lib/urls'
import { PublicCalendarClient } from './[slug]/PublicCalendarClient'
import { getPlatformName } from '@/lib/platform'
import { getServerLang, makeServerT } from '@/lib/i18n/server'
import '@/styles/calendar.css'

export async function publicCalendarMetadata(slug: string, basePath: string): Promise<Metadata | null> {
  const lang = await getServerLang()
  const t = makeServerT(lang)
  const link = await getShareLinkBySlug(slug)

  if (!link) {
    return null
  }

  const workspaceName = link.workspaces?.name || t('Content Calendar')
  const brand = await getPublicWorkspaceBrand(link.workspace_id)
  const platformName = await getPlatformName()
  const displayName = brand?.brand_name || workspaceName
  const title = `${displayName} ${t('Content Calendar')}`
  const description = `${t('View the content calendar for')} ${workspaceName}. ${t('Schedule, manage, and publish social media content with')} ${platformName}.`
  const url = `${getAppUrl()}${basePath}/${slug}`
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

export async function PublicCalendarView({ slug, basePath }: { slug: string; basePath: string }) {
  const [link, platformName] = await Promise.all([getShareLinkBySlug(slug), getPlatformName()])
  const lang = await getServerLang()
  const t = makeServerT(lang)

  if (!link) {
    notFound()
  }

  // Wide deterministic initial window around today (past 2 months through the
  // next 13 months) so the initially visible month always shows the shared
  // calendar's data. Narrow "current month only" ranges made a perfectly
  // populated calendar look empty whenever events sat a few months out.
  const now = new Date()
  const initialStart = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000).toISOString()
  const initialEnd = new Date(now.getTime() + 400 * 24 * 60 * 60 * 1000).toISOString()
  const [brand, initialContent] = await Promise.all([
    getPublicWorkspaceBrand(link.workspace_id),
    getPublicContent(link.workspace_id, initialStart, initialEnd),
  ])

  const workspaceName = link.workspaces?.name || t('Content Calendar')
  const displayName = brand?.brand_name || workspaceName
  const refParam = `?ref=${link.workspace_id}`
  const canonicalUrl = `${getAppUrl()}${basePath}/${slug}`

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: `${displayName} ${t('Content Calendar')}`,
    description: `${t('View the content calendar for')} ${workspaceName}. ${t('Schedule, manage, and publish social media content with')} ${platformName}.`,
    publisher: {
      '@type': 'Organization',
      name: platformName,
      url: getAppUrl(),
    },
    url: canonicalUrl,
  }

  return (
    <div className="min-h-screen">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\u003c") }}
      />
      <PublicCalendarClient
        slug={slug}
        initialContent={initialContent}
        initialStart={initialStart}
        initialEnd={initialEnd}
        workspaceName={displayName}
        brandLogoUrl={brand?.logo_url || null}
        industry={brand?.industry || null}
        registerUrl={`/register${refParam}`}
      />
    </div>
  )
}