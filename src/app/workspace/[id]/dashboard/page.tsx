import { getWorkspaceDashboardData } from '@/lib/actions/dashboard'
import { Dashboard } from '@/components/dashboard/Dashboard'

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function DashboardPage({ params }: PageProps) {
  const { id } = await params
  const data = await getWorkspaceDashboardData(id)
  return <Dashboard data={data} workspaceId={id} />
}