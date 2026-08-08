import { getWorkspaceRole } from '@/lib/actions/members'
import { ContentLibrary } from '@/components/content-library/ContentLibrary'

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function WorkspaceContentPage({ params }: PageProps) {
  const { id } = await params
  const role = await getWorkspaceRole(id)

  return <ContentLibrary workspaceId={id} role={role} />
}