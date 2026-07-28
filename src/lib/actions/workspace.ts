'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { checkWorkspaceCreationLimit } from './billing'
import { createReferral } from './referrals'

type WorkspaceState = { error?: string } | undefined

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

  const limitCheck = await checkWorkspaceCreationLimit()
  if (!limitCheck.allowed) {
    return { error: `Workspace limit reached (${limitCheck.current}/${limitCheck.limit}). Upgrade your plan to create more workspaces.` }
  }

  const { error } = await supabase.from('workspaces').insert({
    name: name.trim(),
    owner_id: user.id,
  })

  if (error) {
    return { error: error.message }
  }

  const referredBy = user.user_metadata?.referred_by as string | undefined
  if (referredBy) {
    await createReferral(referredBy, user.email || undefined)
  }

  revalidatePath('/', 'layout')
  redirect('/content')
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

  let memberWorkspaces: any[] = []
  if (missingMemberIds.length > 0) {
    const { data: mw } = await supabase
      .from('workspaces')
      .select('*')
      .in('id', missingMemberIds)
      .is('deleted_at', null)
    memberWorkspaces = mw || []
  }

  return [...(owned || []), ...memberWorkspaces]
}
