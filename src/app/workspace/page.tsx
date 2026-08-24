import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { requireUser } from '@/lib/supabase/guards'
import { getWorkspaceManagementData } from '@/lib/actions/workspace'
import { WorkspaceManager, type WorkspaceUser } from './WorkspaceManager'

export const metadata = {
  title: 'Workspaces | PortfolioHub',
}

export default async function WorkspacesPage() {
  const user = await requireUser()

  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)
  const { data: profile } = await supabase
    .from('profiles')
    .select('display_name, avatar_url')
    .eq('id', user.id)
    .maybeSingle()

  const workspaces = await getWorkspaceManagementData()

  const isAdmin = workspaces.some((w) => w.is_owner)

  // Anyone with no workspaces at all (fresh self-registered account) can
  // bootstrap their own workspace — they become the Admin of it.
  const canCreateWorkspace = isAdmin || workspaces.length === 0

  // Server-side landing: Admins (workspace owners) always get the workspace
  // directory. Managers and Employees are routed straight into their assigned
  // workspace when they have exactly one; otherwise they keep the directory,
  // which only ever lists workspaces they are assigned to.
  if (!isAdmin && workspaces.length === 1) {
    redirect(`/workspace/${workspaces[0].id}/dashboard`)
  }

  const displayName =
    profile?.display_name ||
    (typeof user.user_metadata?.name === 'string' ? user.user_metadata.name : '') ||
    user.email?.split('@')[0] ||
    'Admin'

  const workspaceUser: WorkspaceUser = {
    name: displayName,
    email: user.email || null,
    avatarUrl:
      profile?.avatar_url ||
      (typeof user.user_metadata?.avatar_url === 'string' ? user.user_metadata.avatar_url : null),
  }

  return <WorkspaceManager initialWorkspaces={workspaces} user={workspaceUser} canCreateWorkspace={canCreateWorkspace} />
}
