import { getCurrentUser } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { StrategyTemplatesGallery } from '@/components/strategy-studio/StrategyTemplatesGallery'
import { listTemplatesSummary } from '@/lib/actions/strategy-templates'
import '@/styles/strategy-editor.css'
import { getServerLang, makeServerT } from '@/lib/i18n/server'


export const metadata = {
  title: 'Strategy Templates | PortfolioHub',
  description: 'Start your strategy from a ready template: social media, content, brand, restaurants, real estate and more.',
}

export default async function StrategyTemplatesPage() {
  const t = makeServerT(await getServerLang())
  const user = await getCurrentUser()
  if (!user) return null

  const owned = await prisma.workspace.findFirst({
    where: { ownerId: user.id, deletedAt: null },
    select: { id: true },
  })
  const workspaceId = owned?.id || null

  if (!workspaceId) {
    return (
      <div className="flex items-center justify-center py-16">
        <p className="text-sm text-[var(--color-text-muted)]">
          {t('Create a workspace to get started.')}
        </p>
      </div>
    )
  }

  let templates: Awaited<ReturnType<typeof listTemplatesSummary>> = []
  let initialError: string | null = null
  try {
    templates = await listTemplatesSummary(workspaceId)
  } catch (err) {
    initialError = err instanceof Error ? err.message : t('Failed to load templates')
  }

  return <StrategyTemplatesGallery workspaceId={workspaceId} initialTemplates={templates} initialError={initialError} />
}
