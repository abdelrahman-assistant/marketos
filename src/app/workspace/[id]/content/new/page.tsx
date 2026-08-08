import { NewPost } from '@/components/post-studio/NewPost'

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function WorkspaceNewContentPage({ params }: PageProps) {
  const { id } = await params

  return <NewPost workspaceId={id} />
}