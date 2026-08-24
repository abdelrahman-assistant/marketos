import { StrategyTemplatesGallery } from '@/components/strategy-studio/StrategyTemplatesGallery'
import { listTemplatesSummary } from '@/lib/actions/strategy-templates'
import '@/styles/strategy-editor.css'

export const metadata = {
  title: 'Strategy Templates | PortfolioHub',
  description: 'Start your strategy from a ready template: social media, content, brand, restaurants, real estate and more.',
}

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function WorkspaceStrategyTemplatesPage({ params }: PageProps) {
  const { id } = await params

  let templates: Awaited<ReturnType<typeof listTemplatesSummary>> = []
  let initialError: string | null = null
  try {
    templates = await listTemplatesSummary(id)
  } catch (err) {
    initialError = err instanceof Error ? err.message : 'Failed to load templates'
  }

  return <StrategyTemplatesGallery workspaceId={id} initialTemplates={templates} initialError={initialError} />
}