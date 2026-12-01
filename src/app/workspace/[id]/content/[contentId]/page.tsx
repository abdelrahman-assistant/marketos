import { getWorkspaceRole, getWorkspaceMembers, requireUser } from '@/lib/actions/members'
import { must, mustAsync } from '@/lib/action-result'
import { getContent } from '@/lib/actions/content'
import { PostStudio } from '@/components/post-studio/PostStudio'

interface PageProps {
  params: Promise<{ id: string; contentId: string }>
}

export default async function WorkspaceContentDetailPage({ params }: PageProps) {
  const { id, contentId } = await params

  let content = null
  try {
    content = must(await getContent(contentId))
  } catch {
    content = null
  }

  const role = await getWorkspaceRole(id)

  let currentUserId: string | null = null
  try {
    const { user } = await requireUser()
    currentUserId = user.id
  } catch {
    currentUserId = null
  }

  let members: Awaited<ReturnType<typeof getWorkspaceMembers>> = []
  try {
    members = await getWorkspaceMembers(id)
  } catch {
    members = []
  }

  return (
    <PostStudio
      workspaceId={id}
      initialContent={content}
      role={role}
      currentUserId={currentUserId}
      members={members}
    />
  )
}
