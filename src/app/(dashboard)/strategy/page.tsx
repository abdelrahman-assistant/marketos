import { getCurrentUser } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { StrategyLibrary } from '@/components/strategy-studio/StrategyLibrary'
import { listStrategies } from '@/lib/actions/strategy'
import { getServerLang, makeServerT } from '@/lib/i18n/server'


export default async function StrategyPage() {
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

  let strategies: Awaited<ReturnType<typeof listStrategies>> = []
  let initialError: string | null = null
  try {
    strategies = await listStrategies(workspaceId)
  } catch (err) {
    initialError = err instanceof Error ? err.message : t('Failed to load strategies')
  }

  return (
    <StrategyLibrary
      workspaceId={workspaceId}
      initialStrategies={strategies}
      initialError={initialError}
    />
  )
}
