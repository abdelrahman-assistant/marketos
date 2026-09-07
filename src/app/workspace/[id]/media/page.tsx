import { FilesLibrary } from '@/components/files/FilesLibrary'
import { requireWorkspaceAccess } from '@/lib/actions/members'
import { getCurrentUser } from '@/lib/auth'
import { getServerLang, makeServerT } from '@/lib/i18n/server'


interface PageProps {
  params: Promise<{ id: string }>
}

export default async function WorkspaceFilesPage({ params }: PageProps) {
  const t = makeServerT(await getServerLang())
  const { id } = await params

  const { role } = await requireWorkspaceAccess(id)
  const canManage = role === 'admin' || role === 'manager'
  const user = await getCurrentUser()

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-[var(--color-text-primary)]">{t('Files')}</h1>
      </div>
      <FilesLibrary workspaceId={id} canManage={canManage} userId={user ? user.id : ''} />
    </div>
  )
}