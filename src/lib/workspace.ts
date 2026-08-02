import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import type { Workspace } from '@/types'

const ACTIVE_WORKSPACE_COOKIE = 'active_workspace'

async function getActiveWorkspaceId(supabase: ReturnType<typeof createClient>, userId: string): Promise<string | null> {
  const cookieStore = await cookies()
  const activeId = cookieStore.get(ACTIVE_WORKSPACE_COOKIE)?.value
  if (!activeId) return null

  const { data: owned } = await supabase
    .from('workspaces')
    .select('id')
    .eq('id', activeId)
    .eq('owner_id', userId)
    .is('deleted_at', null)
    .maybeSingle()

  if (owned?.id) return owned.id

  const { data: member } = await supabase
    .from('workspace_members')
    .select('workspace_id')
    .eq('workspace_id', activeId)
    .eq('user_id', userId)
    .not('accepted_at', 'is', null)
    .maybeSingle()

  return member?.workspace_id || null
}

export async function getUserWorkspaceId(): Promise<string | null> {
  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return null

  const activeId = await getActiveWorkspaceId(supabase, user.id)
  if (activeId) return activeId

  const { data: owned } = await supabase
    .from('workspaces')
    .select('id')
    .eq('owner_id', user.id)
    .is('deleted_at', null)
    .limit(1)

  if (owned?.[0]?.id) return owned[0].id

  const { data: memberWorkspaces } = await supabase
    .from('workspace_members')
    .select('workspace_id')
    .eq('user_id', user.id)
    .not('accepted_at', 'is', null)
    .limit(1)

  return memberWorkspaces?.[0]?.workspace_id || null
}

export async function getWorkspace(): Promise<Workspace | null> {
  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return null

  const activeId = await getActiveWorkspaceId(supabase, user.id)
  if (activeId) {
    const { data: active } = await supabase
      .from('workspaces')
      .select('*')
      .eq('id', activeId)
      .is('deleted_at', null)
      .single()
    if (active) return active as Workspace
  }

  const { data: owned } = await supabase
    .from('workspaces')
    .select('*')
    .eq('owner_id', user.id)
    .is('deleted_at', null)
    .limit(1)

  if (owned?.[0]) return owned[0] as Workspace

  const { data: memberWorkspaces } = await supabase
    .from('workspace_members')
    .select('workspace_id')
    .eq('user_id', user.id)
    .not('accepted_at', 'is', null)
    .limit(1)

  if (memberWorkspaces?.[0]?.workspace_id) {
    const { data: workspace } = await supabase
      .from('workspaces')
      .select('*')
      .eq('id', memberWorkspaces[0].workspace_id)
      .is('deleted_at', null)
      .single()
    return workspace as Workspace | null
  }

  return null
}
