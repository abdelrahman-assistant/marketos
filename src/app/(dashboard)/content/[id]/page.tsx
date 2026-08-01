import { getUserWorkspaceId } from '@/lib/workspace'
import { getWorkspaceRole } from '@/lib/actions/members'
import { getCurrentPlanInfo } from '@/lib/actions/billing'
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
  const planInfo = workspaceId ? await getCurrentPlanInfo() : null
  const canPublish = planInfo?.plan?.has_publishing ?? false

  return <PostStudio workspaceId={workspaceId} initialContent={content} role={role} canPublish={canPublish} />
}
