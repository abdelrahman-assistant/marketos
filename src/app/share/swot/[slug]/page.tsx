import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { getShareLinkBySlug, getPublicWorkspaceBrand } from '@/lib/actions/shared-links'
import { getPublicSwotCards } from '@/lib/actions/swot'
import { getPlatformName } from '@/lib/platform'
import { getAppUrl } from '@/lib/urls'
import { SwotShareClient } from '@/components/swot/SwotShareClient'
import { getServerLang, makeServerT } from '@/lib/i18n/server'

// Public page: cache the rendered route for 60s (ISR) instead of
// rendering on every hit; content edits reappear within a minute.
export const revalidate = 60

interface Props {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const lang = await getServerLang()
  const t = makeServerT(lang)
  const link = await getShareLinkBySlug(slug)

  if (!link) {
    return { title: t('SWOT Analysis not found') }
  }

  const workspaceName = link.workspaces?.name || t('Workspace')
  const brand = await getPublicWorkspaceBrand(link.workspace_id)
  const platformName = await getPlatformName()
  const displayName = brand?.brand_name || workspaceName
  const url = `${getAppUrl()}/share/swot/${slug}`

  return {
    title: `${displayName} ${t('SWOT Analysis')}`,
    description: `${t('View the SWOT analysis for')} ${workspaceName}: ${t('strengths, weaknesses, opportunities, and threats, created with')} ${platformName}.`,
    openGraph: {
      title: `${displayName} ${t('SWOT Analysis')}`,
      description: `${t('View the SWOT analysis for')} ${workspaceName} ${t('created with')} ${platformName}.`,
      url,
      type: 'website',
      siteName: platformName,
      images: brand?.logo_url ? [{ url: brand.logo_url, width: 200, height: 200 }] : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title: `${displayName} ${t('SWOT Analysis')}`,
      description: `${t('View the SWOT analysis for')} ${workspaceName} ${t('created with')} ${platformName}.`,
      images: brand?.logo_url ? [brand.logo_url] : undefined,
    },
    alternates: { canonical: url },
  }
}

export default async function PublicSwotPage({ params }: Props) {
  const { slug } = await params
  const lang = await getServerLang()
  const t = makeServerT(lang)
  const link = await getShareLinkBySlug(slug)

  if (!link) {
    notFound()
  }

  const [cards, brand, platformName] = await Promise.all([
    getPublicSwotCards(link.workspace_id).then((r) => r.data ?? []),
    getPublicWorkspaceBrand(link.workspace_id),
    getPlatformName(),
  ])

  const workspaceName = link.workspaces?.name || t('Workspace')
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