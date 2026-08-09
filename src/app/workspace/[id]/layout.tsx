import { redirect } from 'next/navigation'
import { requireWorkspaceAccess } from '@/lib/actions/members'
import { WorkspaceShell } from '@/components/workspace/WorkspaceShell'
import type { ShellWorkspace } from '@/components/workspace/WorkspaceSidebar'
import type { ShellUser } from '@/components/workspace/WorkspaceHeader'

interface LayoutProps {
  children: React.ReactNode
  params: Promise<{ id: string }>
}

export default async function WorkspaceLayout({ children, params }: LayoutProps) {
  const { id } = await params

  const access = await requireWorkspaceAccess(id, 'viewer').catch(() => null)
  if (!access) redirect('/workspace')
  const { supabase, user, role } = access

  const core = supabase
    .from('workspaces')
    .select('id, name, suspended_at, archived_at, deleted_at')
    .eq('id', id)
    .single()
  const branding = supabase
    .from('workspaces')
    .select('logo_url, theme_color')
    .eq('id', id)
    .single()

  const [{ data: workspace }, { data: profile }, { data: brandingRow }] = await Promise.all([
    core,
    supabase.from('profiles').select('display_name, avatar_url').eq('id', user.id).maybeSingle(),
    branding,
  ])

  if (!workspace || workspace.deleted_at) redirect('/workspace')

  const shellWorkspace: ShellWorkspace = {
    id: workspace.id,
    name: workspace.name,
    logoUrl: brandingRow?.logo_url ?? null,
    themeColor: brandingRow?.theme_color ?? null,
    status: workspace.archived_at ? 'archived' : workspace.suspended_at ? 'paused' : 'active',
  }

  const shellUser: ShellUser = {
    name: profile?.display_name || user.user_metadata?.full_name || user.email?.split('@')[0] || 'User',
    email: user.email ?? null,
    avatarUrl: profile?.avatar_url ?? null,
  }

  return (
    <WorkspaceShell workspace={shellWorkspace} user={shellUser} role={role}>
      {children}
    </WorkspaceShell>
  )
}