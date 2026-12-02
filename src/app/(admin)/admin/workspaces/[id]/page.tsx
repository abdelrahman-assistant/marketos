import { notFound } from 'next/navigation'
import { getAdminWorkspaceDetails } from '@/lib/actions/admin'
import { WorkspaceDetailClient } from './WorkspaceDetailClient'

export default async function AdminWorkspaceDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const ws = await getAdminWorkspaceDetails(id)
  if (!ws) notFound()
  return <WorkspaceDetailClient workspace={ws} />
}
