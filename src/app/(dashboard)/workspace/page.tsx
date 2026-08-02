import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { getWorkspaceManagementData } from '@/lib/actions/workspace'
import { WorkspaceManager } from './WorkspaceManager'

export const metadata = {
  title: 'Workspaces | MarketOS',
}

export default async function WorkspacesPage() {
  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const workspaces = await getWorkspaceManagementData()

  if (workspaces.length === 0) redirect('/workspace/create')

  return <WorkspaceManager initialWorkspaces={workspaces} />
}
