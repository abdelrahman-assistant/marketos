import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { getShareLinkBySlug, getPublicWorkspaceBrand } from '@/lib/actions/shared-links'
import { getPublicSwotCards } from '@/lib/actions/swot'
import { getPlatformName } from '@/lib/platform'
import { SwotShareClient } from '@/components/swot/SwotShareClient'

interface Props {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const link = await getShareLinkBySlug(slug)

  if (!link) {
    return { title: 'SWOT Analysis not found' }
  }

  const workspaceName = link.workspaces?.name || 'Workspace'
  const brand = await getPublicWorkspaceBrand(link.workspace_id)
  const platformName = await getPlatformName()
  const displayName = brand?.brand_name || workspaceName
  const url = `${process.env.NEXT_PUBLIC_APP_URL || 'https://marketos.com'}/share/swot/${slug}`

  return {
    title: `${displayName} SWOT Analysis`,
    description: `View the SWOT analysis for ${workspaceName}: strengths, weaknesses, opportunities, and threats, created with ${platformName}.`,
    openGraph: {
      title: `${displayName} SWOT Analysis`,
      description: `View the SWOT analysis for ${workspaceName} created with ${platformName}.`,
      url,
      type: 'website',
      siteName: platformName,
      images: brand?.logo_url ? [{ url: brand.logo_url, width: 200, height: 200 }] : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title: `${displayName} SWOT Analysis`,
      description: `View the SWOT analysis for ${workspaceName} created with ${platformName}.`,
      images: brand?.logo_url ? [brand.logo_url] : undefined,
    },
    alternates: { canonical: url },
  }
}

export default async function PublicSwotPage({ params }: Props) {
  const { slug } = await params
  const link = await getShareLinkBySlug(slug)

  if (!link) {
    notFound()
  }

  const [cards, brand, platformName] = await Promise.all([
    getPublicSwotCards(link.workspace_id),
    getPublicWorkspaceBrand(link.workspace_id),
    getPlatformName(),
  ])

  const workspaceName = link.workspaces?.name || 'Workspace'
  const displayName = brand?.brand_name || workspaceName
  const refParam = `?ref=${link.workspace_id}`

  return (
    <SwotShareClient
      workspaceName={displayName}
      brandLogoUrl={brand?.logo_url || null}
      cards={cards}
      platformName={platformName}
      registerUrl={`/register${refParam}`}
    />
  )
}