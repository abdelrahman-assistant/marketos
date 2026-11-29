import { getWorkspaceRole } from '@/lib/actions/members'
import { getContents } from '@/lib/actions/content'
import { ContentLibrary } from '@/components/content-library/ContentLibrary'

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function WorkspaceContentPage({ params }: PageProps) {
  const { id } = await params
  const [role, initialContents] = await Promise.all([
    getWorkspaceRole(id),
    getContents(id).catch(() => undefined),
  ])

  return <ContentLibrary workspaceId={id} role={role} initialContents={initialContents} />
}