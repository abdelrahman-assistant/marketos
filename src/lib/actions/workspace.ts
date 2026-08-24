'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { checkWorkspaceCreationLimit } from './billing'
import { createReferral } from './referrals'
import { requireWorkspaceAccess } from './members'
import type { Workspace } from '@/types'

export type WorkspaceState = { error?: string; code?: string; success?: boolean } | undefined

export type WorkspaceStatus = 'active' | 'paused' | 'archived'

export interface WorkspaceManagementData {
  id: string
  name: string
  description: string | null
  logo_url: string | null
  theme_color: string | null
  created_at: string
  updated_at: string
  status: WorkspaceStatus
  is_owner: boolean
  posts_count: number
  members_count: number
  tasks_count: number
  platforms: string[]
  last_activity: string
}

type WorkspaceRow = Workspace & { suspended_at?: string | null; archived_at?: string | null }

export async function createWorkspace(_prevState: WorkspaceState, formData: FormData) {
  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)

  const name = formData.get('name') as string

  if (!name || name.trim().length === 0) {
    return { error: 'Workspace name is required' }
  }

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { error: 'You must be logged in' }
  }

  const { data: memberships } = await supabase
    .from('workspace_members')
    .select('id')
    .eq('user_id', user.id)
    .not('accepted_at', 'is', null)
    .limit(1)

  if ((memberships?.length ?? 0) > 0) {
    const { count: ownedCount } = await supabase
      .from('workspaces')
      .select('id', { count: 'exact', head: true })
      .eq('owner_id', user.id)
      .is('deleted_at', null)

    if ((ownedCount ?? 0) === 0) {
      return { error: 'Only workspace admins can create workspaces' }
    }
  }

  const limitCheck = await checkWorkspaceCreationLimit()
  if (!limitCheck.allowed) {
    return { error: 'Workspace limit reached', code: 'workspace_limit' }
  }

  const { error } = await supabase
    .from('workspaces')
    .insert({ name: name.trim(), owner_id: user.id })

  if (error) {
    return { error: error.message }
  }

  // RLS on the live DB rejects INSERT ... RETURNING, so fetch the id with a
  // separate query instead of using .select() on the insert.
  const { data: workspace, error: fetchError } = await supabase
    .from('workspaces')
    .select('id')
    .eq('owner_id', user.id)
    .eq('name', name.trim())
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (fetchError || !workspace) {
    return { error: fetchError?.message || 'Failed to locate the new workspace' }
  }

  const { error: memberError } = await supabase.from('workspace_members').insert({
    workspace_id: workspace.id,
    user_id: user.id,
    email: user.email ?? null,
    role: 'admin',
    invited_at: new Date().toISOString(),
    accepted_at: new Date().toISOString(),
  })

  if (memberError) {
    return { error: memberError.message }
  }

  const referredBy = user.user_metadata?.referred_by as string | undefined
  if (referredBy) {
    await createReferral(referredBy, user.email || undefined)
  }

  revalidatePath('/', 'layout')
  revalidatePath('/workspace')
  return { success: true }
}

export async function getWorkspaces() {
  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return []
  }

  const { data: owned } = await supabase
    .from('workspaces')
    .select('*')
    .eq('owner_id', user.id)
    .is('deleted_at', null)
    .order('created_at', { ascending: true })

  const { data: memberWorkspaceIds } = await supabase
    .from('workspace_members')
    .select('workspace_id')
    .eq('user_id', user.id)
    .not('accepted_at', 'is', null)

  const memberIds = (memberWorkspaceIds || []).map((m) => m.workspace_id)
  const ownedIds = new Set((owned || []).map((w) => w.id))
  const missingMemberIds = memberIds.filter((id) => !ownedIds.has(id))

  let memberWorkspaces: Workspace[] = []
  if (missingMemberIds.length > 0) {
    const { data: mw } = await supabase
      .from('workspaces')
      .select('*')
      .in('id', missingMemberIds)
      .is('deleted_at', null)
    memberWorkspaces = (mw as Workspace[]) || []
  }

  return [...(owned || []), ...memberWorkspaces]
}

export async function getWorkspaceManagementData(): Promise<WorkspaceManagementData[]> {
  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return []

  const workspaces = (await getWorkspaces()) as WorkspaceRow[]
  if (workspaces.length === 0) return []

  const ids = workspaces.map((w) => w.id)

  const [{ data: contentRows }, { data: platformRows }, { data: memberRows }, { data: taskRows }] =
    await Promise.all([
      supabase
        .from('content')
        .select('workspace_id, updated_at, created_at')
        .in('workspace_id', ids)
        .is('deleted_at', null),
      supabase
        .from('connected_accounts')
        .select('workspace_id, platform')
        .in('workspace_id', ids),
      supabase
        .from('workspace_members')
        .select('workspace_id')
        .in('workspace_id', ids)
        .not('accepted_at', 'is', null),
      supabase
        .from('tasks')
        .select('workspace_id')
        .in('workspace_id', ids)
        .is('deleted_at', null)
        .neq('status', 'done'),
    ])

  const byWorkspace = new Map<string, { posts: number; lastActivity: string }>()
  for (const w of workspaces) {
    byWorkspace.set(w.id, { posts: 0, lastActivity: w.updated_at || w.created_at })
  }
  for (const c of (contentRows as { workspace_id: string; updated_at: string; created_at: string }[]) || []) {
    const entry = byWorkspace.get(c.workspace_id)
    if (!entry) continue
    entry.posts += 1
    const activity = c.updated_at || c.created_at
    if (activity > entry.lastActivity) entry.lastActivity = activity
  }

  const membersByWorkspace = new Map<string, number>()
  for (const m of (memberRows as { workspace_id: string }[]) || []) {
    membersByWorkspace.set(m.workspace_id, (membersByWorkspace.get(m.workspace_id) || 0) + 1)
  }

  const platformsByWorkspace = new Map<string, Set<string>>()
  for (const p of (platformRows as { workspace_id: string; platform: string }[]) || []) {
    if (!platformsByWorkspace.has(p.workspace_id)) platformsByWorkspace.set(p.workspace_id, new Set())
    platformsByWorkspace.get(p.workspace_id)!.add(p.platform)
  }

  const tasksByWorkspace = new Map<string, number>()
  for (const t of (taskRows as { workspace_id: string }[]) || []) {
    tasksByWorkspace.set(t.workspace_id, (tasksByWorkspace.get(t.workspace_id) || 0) + 1)
  }

  return workspaces.map((w) => {
    const stats = byWorkspace.get(w.id)
    return {
      id: w.id,
      name: w.name,
      description: w.description ?? null,
      logo_url: w.logo_url,
      theme_color: w.theme_color ?? null,
      created_at: w.created_at,
      updated_at: w.updated_at,
      status: w.suspended_at ? 'paused' : w.archived_at ? 'archived' : 'active',
      is_owner: w.owner_id === user.id,
      posts_count: stats?.posts || 0,
      members_count: membersByWorkspace.get(w.id) || 0,
      tasks_count: tasksByWorkspace.get(w.id) || 0,
      platforms: [...(platformsByWorkspace.get(w.id) || [])],
      last_activity: stats?.lastActivity || w.created_at,
    }
  })
}

export async function activateWorkspace(workspaceId: string) {
  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const { data: owned } = await supabase
    .from('workspaces')
    .select('id')
    .eq('id', workspaceId)
    .eq('owner_id', user.id)
    .is('deleted_at', null)
    .maybeSingle()

  if (!owned) {
    const { data: member } = await supabase
      .from('workspace_members')
      .select('workspace_id')
      .eq('workspace_id', workspaceId)
      .eq('user_id', user.id)
      .not('accepted_at', 'is', null)
      .maybeSingle()

    if (!member) redirect('/workspace')
  }

  cookieStore.set('active_workspace', workspaceId, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
  })

  redirect(`/workspace/${workspaceId}/dashboard`)
}

export interface WorkspaceSettingsInput {
  name: string
  description?: string | null
  logo_url?: string | null
  theme_color?: string | null
  status?: WorkspaceStatus
}

export async function updateWorkspaceSettings(
  id: string,
  input: WorkspaceSettingsInput,
): Promise<{ error?: string }> {
  const { supabase } = await requireWorkspaceAccess(id, 'manager')

  const trimmedName = input.name.trim()
  if (!trimmedName) return { error: 'Workspace name is required' }

  const allowedStatuses: WorkspaceStatus[] = ['active', 'paused', 'archived']
  const status = input.status && allowedStatuses.includes(input.status) ? input.status : undefined

  const themeColor = input.theme_color?.trim() || null
  const validColor =
    themeColor === null || /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(themeColor)

  const updates: Record<string, string | null> = {
    name: trimmedName,
    description: input.description?.trim() ? input.description.trim() : null,
    logo_url: input.logo_url ?? null,
    theme_color: validColor ? themeColor : null,
  }

  if (status) {
    updates.suspended_at = status === 'paused' ? new Date().toISOString() : null
    updates.archived_at = status === 'archived' ? new Date().toISOString() : null
  }

  const { error } = await supabase.from('workspaces').update(updates).eq('id', id)

  if (error) return { error: error.message }

  revalidatePath('/workspace')
  return {}
}

export async function changeWorkspaceStatus(
  id: string,
  status: WorkspaceStatus,
): Promise<{ error?: string }> {
  const { supabase } = await requireWorkspaceAccess(id, 'admin')

  const allowedStatuses: WorkspaceStatus[] = ['active', 'paused', 'archived']
  if (!allowedStatuses.includes(status)) return { error: 'Invalid status' }

  const { error } = await supabase
    .from('workspaces')
    .update({
      suspended_at: status === 'paused' ? new Date().toISOString() : null,
      archived_at: status === 'archived' ? new Date().toISOString() : null,
    })
    .eq('id', id)

  if (error) return { error: error.message }

  revalidatePath('/workspace')
  return {}
}

export async function archiveWorkspace(id: string): Promise<{ error?: string }> {
  const { supabase } = await requireWorkspaceAccess(id, 'admin')

  const { error } = await supabase
    .from('workspaces')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', id)

  if (error) return { error: error.message }

  const cookieStore = await cookies()
  cookieStore.delete('active_workspace')

  revalidatePath('/workspace')
  return {}
}
