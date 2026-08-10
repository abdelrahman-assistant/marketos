import { getUserWorkspaceId } from '@/lib/workspace'
import { getWorkspaceRole, getWorkspaceMembers, requireUser } from '@/lib/actions/members'
import { getContent } from '@/lib/actions/content'
import { PostStudio } from '@/components/post-studio/PostStudio'

export default async function ContentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const workspaceId = await getUserWorkspaceId()

  let content = null
  try {
    content = await getContent(id)
  } catch {
    content = null
  }

  const role = workspaceId ? await getWorkspaceRole(workspaceId) : null

  let currentUserId: string | null = null
  let members: Awaited<ReturnType<typeof getWorkspaceMembers>> = []
  if (workspaceId) {
    try {
      const { user } = await requireUser()
      currentUserId = user.id
    } catch {
      currentUserId = null
    }
    try {
      members = await getWorkspaceMembers(workspaceId)
    } catch {
      members = []
    }
  }

  return (
    <PostStudio
      workspaceId={workspaceId}
      initialContent={content}
      role={role}
      currentUserId={currentUserId}
      members={members}
    />
  )
}
