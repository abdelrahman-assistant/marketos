import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { getPublicContentShare } from '@/lib/actions/content-shares'
import { getPlatformName } from '@/lib/platform'
import { getAppUrl } from '@/lib/urls'
import { ContentShareClient } from '@/components/content-library/ContentShareClient'
import { getServerLang, makeServerT } from '@/lib/i18n/server'

// Public page: cache the rendered route for 60s (ISR) instead of
// rendering on every hit; content edits reappear within a minute.
export const revalidate = 60

interface Props {
  params: Promise<{ publicId: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { publicId } = await params
  const lang = await getServerLang()
  const t = makeServerT(lang)
  const data = (await getPublicContentShare(publicId)).data ?? null

  if (!data) {
    return { title: t('Content not found') }
  }

  const platformName = await getPlatformName()
  const displayName = data.workspace.brand_name || data.workspace.name
  const title = `${data.content.title || data.content.caption || t('Content')} — ${displayName}`
  const url = `${getAppUrl()}/share/content/${publicId}`

  return {
    title,
    description: data.content.caption
      ? `${data.content.caption.slice(0, 160)} — ${t('shared with')} ${platformName}.`
      : `${t('Marketing content from')} ${displayName}, ${t('created with')} ${platformName}.`,
    openGraph: {
      title,
      description: data.content.caption
        ? `${data.content.caption.slice(0, 160)} — ${t('shared with')} ${platformName}.`
        : `${t('Marketing content from')} ${displayName}, ${t('created with')} ${platformName}.`,
      url,
      type: 'website',
      siteName: platformName,
      images: data.content.media_urls?.[0] ? [{ url: data.content.media_urls[0] }] : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description: data.content.caption
        ? `${data.content.caption.slice(0, 160)} — ${t('shared with')} ${platformName}.`
        : `${t('Marketing content from')} ${displayName}, ${t('created with')} ${platformName}.`,
      images: data.content.media_urls?.[0] ? [data.content.media_urls[0]] : undefined,
    },
    alternates: { canonical: url },
  }
}

export default async function PublicContentPage({ params }: Props) {
  const { publicId } = await params
  const lang = await getServerLang()
  const t = makeServerT(lang)
  const [data, platformName] = await Promise.all([
    getPublicContentShare(publicId).then((r) => r.data ?? null),
    getPlatformName(),
  ])

  if (!data) notFound()

  const refParam = `?ref=${data.content.workspace_id}`
  const canonicalUrl = `${getAppUrl()}/share/content/${publicId}`
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    headline: data.content.title || data.content.caption || t('Marketing content'),
    publisher: { '@type': 'Organization', name: platformName, url: getAppUrl() },
    url: canonicalUrl,
  }

  return (
    <div className="min-h-screen">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\u003c") }}
      />
      <ContentShareClient
        content={data.content}
        workspaceName={data.workspace.brand_name || data.workspace.name}
        brandLogoUrl={data.workspace.logo_url}
        platformName={platformName}
        registerUrl={`/register${refParam}`}
        publicId={publicId}
      />
    </div>
  )
}
