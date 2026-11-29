import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { getPublicPlanning, getPublicPlanningItems } from '@/lib/actions/planning-documents'
import { getPlatformName } from '@/lib/platform'
import { getAppUrl } from '@/lib/urls'
import { PlanningShareClient } from '@/components/planning/PlanningShareClient'
import type { PlanningItem } from '@/types'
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
  const data = await getPublicPlanning(slug)

  if (!data) {
    return { title: `${t('Planning not found')} | Marktos` }
  }

  const platformName = await getPlatformName()
  const title = `${t('Content Planning')} — ${data.workspace.brand_name || data.workspace.name} | ${platformName}`
  const url = `${getAppUrl()}/share/planning/${slug}`

  return {
    title,
    description: `${t('Content planning sheet for')} ${data.workspace.brand_name || data.workspace.name}. ${t('Plan, organize, and track your marketing content.')}`,
    openGraph: {
      title,
      description: `${t('Content planning sheet created with')} ${platformName}`,
      url,
      type: 'website',
      siteName: platformName,
      images: data.workspace.logo_url ? [{ url: data.workspace.logo_url, width: 200, height: 200 }] : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description: `${t('Content planning sheet created with')} ${platformName}`,
      images: data.workspace.logo_url ? [data.workspace.logo_url] : undefined,
    },
    alternates: { canonical: url },
  }
}

export default async function SharePlanningPage({ params }: Props) {
  const { slug } = await params
  const lang = await getServerLang()
  const t = makeServerT(lang)
  const [data, platformName] = await Promise.all([
    getPublicPlanning(slug),
    getPlatformName(),
  ])

  if (!data) notFound()

  let allItems: PlanningItem[] = []
  try {
    allItems = await getPublicPlanningItems(data.document.id)
  } catch {
    allItems = []
  }

  return (
    <div className="min-h-screen">
      <PlanningShareClient
        items={allItems}
        workspace={{
          name: data.workspace.name,
          logo_url: data.workspace.logo_url,
          brand_name: data.workspace.brand_name,
        }}
        platformName={platformName}
        registerUrl="/register"
      />
    </div>
  )
}
