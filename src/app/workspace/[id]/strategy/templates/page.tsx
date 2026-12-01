import { StrategyTemplatesGallery } from '@/components/strategy-studio/StrategyTemplatesGallery'
import { listTemplatesSummary } from '@/lib/actions/strategy-templates'
import { must, type ActionData } from '@/lib/action-result'
import { getServerLang, makeServerT } from '@/lib/i18n/server'
import '@/styles/strategy-editor.css'

export const metadata = {
  title: 'Strategy Templates | MarketOS',
  description: 'Start your strategy from a ready template: social media, content, brand, restaurants, real estate and more.',
}

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function WorkspaceStrategyTemplatesPage({ params }: PageProps) {
  const { id } = await params
  const t = makeServerT(await getServerLang())

  let templates: ActionData<Awaited<ReturnType<typeof listTemplatesSummary>>> = []
  let initialError: string | null = null
  try {
    templates = must(await listTemplatesSummary(id))
  } catch (err) {
    initialError = err instanceof Error ? err.message : t('Failed to load templates')
  }

  return <StrategyTemplatesGallery workspaceId={id} initialTemplates={templates} initialError={initialError} />
}