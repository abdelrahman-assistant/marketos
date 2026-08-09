'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { getSiteUrl, getSafeRedirect } from '@/lib/urls'
import { requireUser, requireWorkspaceOwner, requireContentOwner, requireWorkspaceAccess } from './members'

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
