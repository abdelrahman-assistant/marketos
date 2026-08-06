'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { getSiteUrl, getSafeRedirect } from '@/lib/urls'

async function requireUser() {
  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')
  return { supabase, user }
}

async function requireWorkspaceOwner(workspaceId: string) {
  const { supabase, user } = await requireUser()
  const { data: workspace } = await supabase
    .from('workspaces')
    .select('owner_id')
    .eq('id', workspaceId)
    .single()
  if (!workspace || workspace.owner_id !== user.id) throw new Error('Forbidden')
  return { supabase, user, workspace }
}

async function requireContentOwner(contentId: string) {
  const { supabase, user } = await requireUser()
  const { data: content } = await supabase
    .from('content')
    .select('id, workspace_id')
    .eq('id', contentId)
    .single()
  if (!content) throw new Error('Content not found')
  const { data: workspace } = await supabase
    .from('workspaces')
    .select('owner_id')
    .eq('id', content.workspace_id)
    .single()
  if (!workspace || workspace.owner_id !== user.id) throw new Error('Forbidden')
  return { supabase, user, content }
}

async function requireWorkspaceAccess(workspaceId: string, minRole: 'viewer' | 'editor' | 'owner' = 'viewer') {
  const { supabase, user } = await requireUser()

  const { data: workspace } = await supabase
    .from('workspaces')
    .select('owner_id')
    .eq('id', workspaceId)
    .single()

  if (!workspace) throw new Error('Workspace not found')
  if (workspace.owner_id === user.id) return { supabase, user, role: 'owner' as const }

  const { data: member } = await supabase
    .from('workspace_members')
    .select('role, accepted_at')
    .eq('workspace_id', workspaceId)
    .eq('user_id', user.id)
    .maybeSingle()

  if (!member || !member.accepted_at) throw new Error('Forbidden')

  const hierarchy: Record<string, number> = { viewer: 0, editor: 1, owner: 2 }
  if (hierarchy[member.role] < hierarchy[minRole]) throw new Error('Forbidden')

  return { supabase, user, role: member.role as 'owner' | 'editor' | 'viewer' }
}

export { requireUser, requireWorkspaceOwner, requireContentOwner, requireWorkspaceAccess }

export async function signup(_prevState: { error?: string; success?: string } | undefined, formData: FormData) {
  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)

  const email = formData.get('email') as string
  const password = formData.get('password') as string
  const displayName = formData.get('displayName') as string
  const ref = formData.get('ref') as string

  if (!email || !password) {
    return { error: 'Email and password are required' }
  }

  if (password.length < 6) {
    return { error: 'Password must be at least 6 characters' }
  }

  const metadata: Record<string, string> = { display_name: displayName || email.split('@')[0] }
  if (ref) {
    metadata.referred_by = ref
  }

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: metadata,
      emailRedirectTo: `${getSiteUrl()}/auth/callback`,
    },
  })

  if (error) {
    return { error: error.message }
  }

  if (!data.session) {
    redirect('/verify-email')
  }

  const redirectTarget = getSafeRedirect(formData.get('redirect') as string, '/workspace/create')
  revalidatePath('/', 'layout')
  redirect(redirectTarget)
}

export async function login(_prevState: { error?: string; success?: string } | undefined, formData: FormData) {
  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)

  const email = formData.get('email') as string
  const password = formData.get('password') as string

  if (!email || !password) {
    return { error: 'Email and password are required' }
  }

  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })

  if (error) {
    console.error('Login error:', error)
    return { error: error.message }
  }

  const redirectTarget = getSafeRedirect(formData.get('redirect') as string, '/workspace')
  revalidatePath('/', 'layout')
  redirect(redirectTarget)
}

export async function resetPassword(_prevState: { error?: string; success?: string } | undefined, formData: FormData) {
  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)

  const email = formData.get('email') as string

  if (!email) {
    return { error: 'Email is required' }
  }

  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${getSiteUrl()}/update-password`,
  })

  if (error) {
    return { error: error.message }
  }

  return { success: 'Check your email for the reset link' }
}

export async function updatePassword(_prevState: { error?: string; success?: string } | undefined, formData: FormData) {
  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)

  const password = formData.get('password') as string

  if (!password || password.length < 6) {
    return { error: 'Password must be at least 6 characters' }
  }

  const { error } = await supabase.auth.updateUser({ password })

  if (error) {
    return { error: error.message }
  }

  redirect('/login?reset=success')
}

export async function signout() {
  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)
  await supabase.auth.signOut()
}
