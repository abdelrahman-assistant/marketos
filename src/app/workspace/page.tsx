import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { requireUser } from '@/lib/supabase/guards'
import { getWorkspaceManagementData } from '@/lib/actions/workspace'
import { WorkspaceManager, type WorkspaceUser } from './WorkspaceManager'

export const metadata = {
  title: 'Workspaces | MarketOS',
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

  return <WorkspaceManager initialWorkspaces={workspaces} user={workspaceUser} />
}
