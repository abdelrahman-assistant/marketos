'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { checkWorkspaceCreationLimit } from './billing'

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

  const limitCheck = await checkWorkspaceCreationLimit(user.id)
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

  const { data } = await supabase
    .from('workspaces')
    .select('*')
    .eq('owner_id', user.id)
    .is('deleted_at', null)
    .order('created_at', { ascending: true })
    .limit(1)

  return data || []
}
