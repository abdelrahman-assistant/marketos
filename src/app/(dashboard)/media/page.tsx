import { getCurrentUser } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { MediaPageClient } from './MediaPageClient'
import { getServerLang, makeServerT } from '@/lib/i18n/server'


export default async function MediaPage() {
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
      <div>
        <h1 className="text-xl font-bold text-[var(--color-text-primary)] mb-6">{t('Media')}</h1>
        <div className="flex flex-col items-center justify-center py-16">
          <p className="text-sm text-[var(--color-text-muted)]">{t('No workspace found. Create one first.')}</p>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-[var(--color-text-primary)]">{t('Media')}</h1>
      </div>
      <MediaPageClient workspaceId={workspaceId} />
    </div>
  )
}
