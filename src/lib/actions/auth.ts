'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { getServerLang, pick } from '@/lib/i18n/server'
import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { getSiteUrl, getSafeRedirect } from '@/lib/urls'
import { requireUser, requireWorkspaceOwner, requireContentOwner, requireWorkspaceAccess } from './members'
import { isAdminUser } from './admin'

export { requireUser, requireWorkspaceOwner, requireContentOwner, requireWorkspaceAccess }

export async function signup(_prevState: { error?: string; success?: string } | undefined, formData: FormData) {
  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)

  const email = formData.get('email') as string
  const password = formData.get('password') as string
  const displayName = formData.get('displayName') as string
  const ref = formData.get('ref') as string

  if (!email || !password) {
    return { error: pick(await getServerLang(), 'Email and password are required', 'البريد الإلكتروني وكلمة المرور مطلوبان') }
  }

  if (password.length < 6) {
    return { error: pick(await getServerLang(), 'Password must be at least 6 characters', 'يجب أن تكون كلمة المرور 6 أحرف على الأقل') }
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
    return { error: pick(await getServerLang(), 'Email and password are required', 'البريد الإلكتروني وكلمة المرور مطلوبان') }
  }

  const { data: signInData, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })

  if (error) {
    console.error('Login error:', error)
    return { error: error.message }
  }

  const userId = signInData.user?.id
  if (userId && (await isAdminUser(userId))) {
    revalidatePath('/', 'layout')
    redirect('/admin')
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
    return { error: pick(await getServerLang(), 'Email is required', 'البريد الإلكتروني مطلوب') }
  }

  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${getSiteUrl()}/update-password`,
  })

  if (error) {
    return { error: error.message }
  }

  return { success: pick(await getServerLang(), 'Check your email for the reset link', 'تحقق من بريدك الإلكتروني للحصول على رابط إعادة التعيين') }
}

export async function updatePassword(_prevState: { error?: string; success?: string } | undefined, formData: FormData) {
  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)

  const password = formData.get('password') as string

  if (!password || password.length < 6) {
    return { error: pick(await getServerLang(), 'Password must be at least 6 characters', 'يجب أن تكون كلمة المرور 6 أحرف على الأقل') }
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
