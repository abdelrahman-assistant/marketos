import { getWorkspaceRole } from '@/lib/actions/members'
import { getCurrentPlanInfo } from '@/lib/actions/billing'
import { getContent } from '@/lib/actions/content'
import { PostStudio } from '@/components/post-studio/PostStudio'

interface PageProps {
  params: Promise<{ id: string; contentId: string }>
}

export default async function WorkspaceContentDetailPage({ params }: PageProps) {
  const { id, contentId } = await params

  let content = null
  try {
    content = await getContent(contentId)
  } catch {
    content = null
  }

  const role = await getWorkspaceRole(id)
  const planInfo = await getCurrentPlanInfo()
  const canPublish = planInfo.plan.has_publishing

  return <PostStudio workspaceId={id} initialContent={content} role={role} canPublish={canPublish} />
}