import { redirect } from 'next/navigation'
import { requireUser } from '@/lib/supabase/guards'
import { getWorkspaceManagementData } from '@/lib/actions/workspace'
import CreateWorkspaceForm from './CreateWorkspaceForm'

export const metadata = {
  title: 'Create workspace | PortfolioHub',
}

export default async function CreateWorkspacePage() {
  await requireUser()

  const workspaces = await getWorkspaceManagementData()
  const isAdmin = workspaces.some((w) => w.is_owner)

  // Mirror the directory page gate: only workspace owners (admins) or users
  // with no workspace at all may bootstrap one. Everyone else is routed back
  // to the directory instead of hitting a dead-end error.
  const canCreateWorkspace = isAdmin || workspaces.length === 0
  if (!canCreateWorkspace) {
    redirect('/workspace')
  }

  return <CreateWorkspaceForm />
}
