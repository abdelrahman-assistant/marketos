import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { getPublicStrategy, getPublicStrategyVersions } from '@/lib/actions/strategy-shares'
import { getPlatformName } from '@/lib/platform'
import { getAppUrl } from '@/lib/urls'
import { ShareStrategyClient } from '@/components/strategy-studio/ShareStrategyClient'
import '@/styles/strategy-editor.css'
import { getServerLang, makeServerT } from '@/lib/i18n/server'

// Public page: cache the rendered route for 60s (ISR) instead of
// rendering on every hit; content edits reappear within a minute.
export const revalidate = 60

interface Props {
  params: Promise<{ slug: string }>
}

function extractText(doc: Record<string, unknown> | null): string {
  if (!doc) return ''
  const parts: string[] = []
  const walk = (node: Record<string, unknown>) => {
    if (node.type === 'text') {
      parts.push(String(node.text ?? ''))
      return
    }
    if (node.type === 'paragraph' || node.type === 'heading') parts.push('\n')
    const children = (node.content as Record<string, unknown>[] | undefined) ?? []
    children.forEach(walk)
  }
  walk(doc)
  return parts.join(' ').replace(/\s+/g, ' ').trim()
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const t = makeServerT(await getServerLang())
  const { slug } = await params
  const data = (await getPublicStrategy(slug)).data ?? null

  if (!data) {
    return { title: t('الاستراتيجية غير موجودة') }
  }

  const platformName = await getPlatformName()
  const title = `${data.strategy.title || t('استراتيجية')} — ${data.workspace.brand_name || data.workspace.name}`
  const excerpt = extractText(data.strategy.content).slice(0, 160)
  const url = `${getAppUrl()}/share/strategy/${slug}`

  return {
    title,
    description: excerpt || `استراتيجية ${data.workspace.brand_name || data.workspace.name} — أنشئ استراتيجيتك الخاصة مع ${platformName}.`,
    openGraph: {
      title,
      description: excerpt,
      url,
      type: 'article',
      siteName: platformName,
      images: data.workspace.logo_url ? [{ url: data.workspace.logo_url, width: 200, height: 200 }] : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description: excerpt,
      images: data.workspace.logo_url ? [data.workspace.logo_url] : undefined,
    },
    alternates: { canonical: url },
  }
}

export default async function ShareStrategyPage({ params }: Props) {
  const t = makeServerT(await getServerLang())
  const { slug } = await params
  const [data, platformName] = await Promise.all([
    getPublicStrategy(slug).then((r) => r.data ?? null),
    getPlatformName(),
  ])

  if (!data) notFound()

  const versionsData = (await getPublicStrategyVersions(data.strategy.id)).data ?? null
  const refParam = `?ref=${data.strategy.workspace_id}`
  const canonicalUrl = `${getAppUrl()}/share/strategy/${slug}`
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: data.strategy.title || t('استراتيجية'),
    author: { '@type': 'Person', name: data.authorEmail || data.workspace.brand_name || 'Owner' },
    publisher: { '@type': 'Organization', name: platformName, url: getAppUrl() },
    dateModified: data.strategy.updated_at,
    url: canonicalUrl,
  }

  return (
    <div className="min-h-screen">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\u003c") }}
      />
      <ShareStrategyClient
        slug={slug}
        strategy={data.strategy}
        workspace={data.workspace}
        authorName={data.authorEmail}
        versionCount={data.versionCount}
        versions={versionsData ?? []}
        platformName={platformName}
        registerUrl={`/register${refParam}`}
      />
    </div>
  )
}
