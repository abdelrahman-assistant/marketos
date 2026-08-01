import { getUserWorkspaceId } from '@/lib/workspace'
import { getWorkspaceRole } from '@/lib/actions/members'
import { ContentLibrary } from '@/components/content-library/ContentLibrary'

export default async function ContentPage() {
  const workspaceId = await getUserWorkspaceId()
  const role = workspaceId ? await getWorkspaceRole(workspaceId) : null

  return <ContentLibrary workspaceId={workspaceId} role={role} />
}
