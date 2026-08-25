import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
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
  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)

  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { data: workspaces } = await supabase
    .from('workspaces')
    .select('id')
    .eq('owner_id', user?.id)
    .is('deleted_at', null)
    .limit(1)

  const workspaceId = workspaces?.[0]?.id || null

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
