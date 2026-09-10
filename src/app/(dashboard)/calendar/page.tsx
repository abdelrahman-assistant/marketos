import { getCurrentUser } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { CalendarView } from '@/components/CalendarView'
import { CalendarShareButton } from '@/components/CalendarShareButton'
import '@/styles/calendar.css'
import { getServerLang, makeServerT } from '@/lib/i18n/server'


export default async function CalendarPage() {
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
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-xl font-bold text-[var(--color-text-primary)]">
            {t('Calendar')}
          </h1>
        </div>
        <div className="flex flex-col items-center justify-center py-16">
          <p className="text-sm text-[var(--color-text-muted)]">
            {t('No workspace found. Create one first.')}
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-[calc(100vh-8rem)] min-h-[640px] flex-col">
      <div className="min-h-0 flex-1">
        <CalendarView
          workspaceId={workspaceId}
          headerActions={<CalendarShareButton workspaceId={workspaceId} />}
        />
      </div>
    </div>
  )
}
