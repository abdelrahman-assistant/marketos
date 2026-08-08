import { redirect } from 'next/navigation'
import { getWorkspaceManagementData } from '@/lib/actions/workspace'
import { WorkspaceManager } from './WorkspaceManager'

export const metadata = {
  title: 'Workspaces | MarketOS',
}

export default async function WorkspacesPage() {
  const workspaces = await getWorkspaceManagementData()

  if (workspaces.length === 0) redirect('/workspace/create')

  return <WorkspaceManager initialWorkspaces={workspaces} />
}
