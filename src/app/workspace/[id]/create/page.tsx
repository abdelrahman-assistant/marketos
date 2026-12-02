import { listIdeas } from '@/lib/actions/ideas'
import { IdeasBoard } from '@/components/ideas/IdeasBoard'

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function WorkspaceCreatePage({ params }: PageProps) {
  const { id } = await params
  const ideas = await listIdeas(id).then((r) => (r.ok ? r.data : undefined)).catch(() => undefined)
  return <IdeasBoard workspaceId={id} initialIdeas={ideas} />
}
