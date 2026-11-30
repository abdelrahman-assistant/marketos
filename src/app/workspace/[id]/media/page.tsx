import { FilesLibrary } from '@/components/files/FilesLibrary'
import { requireWorkspaceAccess } from '@/lib/actions/members'
import { getCurrentUser } from '@/lib/auth'
import { getMedia } from '@/lib/actions/media'
import { getMediaFiles } from '@/lib/actions/mediaFile'


interface PageProps {
  params: Promise<{ id: string }>
}

export default async function WorkspaceFilesPage({ params }: PageProps) {
  const { id } = await params

  const { role } = await requireWorkspaceAccess(id)
  const canManage = role === 'admin' || role === 'manager'
  const user = await getCurrentUser()
  const [initialCloudinary, initialLocal] = await Promise.all([
    getMedia(id).catch(() => undefined),
    user ? getMediaFiles(user.id).catch(() => undefined) : Promise.resolve([]),
  ])

  return (
    <div>
      <FilesLibrary workspaceId={id} canManage={canManage} userId={user ? user.id : ''}
        initialCloudinary={initialCloudinary && initialLocal ? initialCloudinary : undefined}
        initialLocal={initialCloudinary && initialLocal ? initialLocal : undefined} />
    </div>
  )
}