import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { getShareLinkBySlug, getPublicContent, getPublicWorkspaceBrand } from '@/lib/actions/shared-links'
import { PublicCalendarClient } from './PublicCalendarClient'
import { getPlatformName } from '@/lib/platform'
import '@/styles/calendar.css'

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
    <div className="min-h-screen">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <PublicCalendarClient
        slug={slug}
        initialContent={initialContent}
        workspaceName={displayName}
        brandLogoUrl={brand?.logo_url || null}
        registerUrl={`/register${refParam}`}
      />
    </div>
  )
}
