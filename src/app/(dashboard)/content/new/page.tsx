import { getUserWorkspaceId } from '@/lib/workspace'
import { NewPost } from '@/components/post-studio/NewPost'

export default async function NewContentPage() {
  const workspaceId = await getUserWorkspaceId()
  return <NewPost workspaceId={workspaceId} />
}
