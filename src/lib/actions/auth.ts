'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import { getServerLang, pick } from '@/lib/i18n/server'
import { actionAllowed, ipAllowed, clientIpFrom, securityLog } from '@/lib/action-rate-limit'
import { headers } from 'next/headers'

async function ipOk(bucket: string, max = 30) {
  const h = await headers()
  const ip = clientIpFrom((n) => h.get(n))
  const ok = ipAllowed(bucket, ip, max)
  if (!ok) securityLog('rate_limited', { bucket, ip })
  return ok
}
import { getAppUrl, getSafeRedirect } from '@/lib/urls'
import {
  createUser,
  verifyPassword,
  updatePassword as updateUserPassword,
  createSession,
  deleteSession,
  createEmailVerificationToken,
  createPasswordResetToken,
  validatePasswordResetToken,
  deletePasswordResetToken,
  getUserByEmail,
  isAdminUser,
  SESSION_EXPIRES_IN,
} from '@/lib/auth'
import { requireUser, requireWorkspaceOwner, requireContentOwner, requireWorkspaceAccess } from './members'

export { requireUser, requireWorkspaceOwner, requireContentOwner, requireWorkspaceAccess }

const SESSION_COOKIE = process.env.SESSION_COOKIE_NAME || 'session_token'

async function setSessionCookie(token: string, isAdmin = false) {
  const cookieStore = await cookies()
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_EXPIRES_IN / 1000,
    secure: process.env.NODE_ENV === 'production',
  })
  cookieStore.set('is_admin', isAdmin ? '1' : '0', {
    httpOnly: false,
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_EXPIRES_IN / 1000,
    secure: process.env.NODE_ENV === 'production',
  })
}

async function clearSessionCookie() {
  const cookieStore = await cookies()
  cookieStore.delete(SESSION_COOKIE)
  cookieStore.delete('is_admin')
}

export async function signup(_prevState: { error?: string; success?: string; email?: string; displayName?: string } | undefined, formData: FormData) {
  const email = formData.get('email') as string
  const password = formData.get('password') as string
  const displayName = formData.get('displayName') as string
  const ref = formData.get('ref') as string

  if (formData.get('ageConfirm') !== 'on') {
    return { email, displayName, error: pick(await getServerLang(), 'You must be 13 or older to create an account.', 'يجب أن يكون عمرك 13 سنة أو أكثر لإنشاء حساب.') }
  }

  if (!email || !password) {
    return { email, displayName, error: pick(await getServerLang(), 'Email and password are required', 'البريد الإلكتروني وكلمة المرور مطلوبان') }
  }
  if (!(await ipOk('signup')) || !actionAllowed(email)) {
    return { email, displayName, error: pick(await getServerLang(), 'Too many attempts. Please try again later.', 'محاولات كثيرة. حاول مرة أخرى لاحقاً.') }
  }

  if (password.length < 6) {
    return { email, displayName, error: pick(await getServerLang(), 'Password must be at least 6 characters', 'يجب أن تكون كلمة المرور 6 أحرف على الأقل') }
  }

  const metadata: Record<string, string> = { display_name: displayName || email.split('@')[0] }
  if (ref) metadata.referred_by = ref
  metadata.age_confirmed_at = new Date().toISOString()

  let user
  try {
    user = await createUser(email, password, metadata)
  } catch (err) {
    return { email, displayName, error: (err as Error).message }
  }

  const token = await createSession(user.id)
  await setSessionCookie(token, !!user.isAdmin)
  try {
    const { prisma } = await import('@/lib/prisma')
    await prisma.user.update({ where: { id: user.id }, data: { language: await getServerLang() } })
  } catch {
    // language falls back to Arabic
  }

  // Transactional emails (never break signup on failure)
  try {
    const { sendVerifyEmail, sendOwnerNewUser } = await import('@/lib/resend/send')
    const verifyToken = await createEmailVerificationToken(user.id)
    const siteUrl = getAppUrl()
    await sendVerifyEmail(email, metadata.display_name, `${siteUrl}/api/verify-email?token=${verifyToken}`)
    await sendOwnerNewUser({
      userName: metadata.display_name,
      userEmail: email,
      registeredAt: new Date().toISOString(),
    })
  } catch (err) {
    console.error('[email] signup emails failed:', err)
  }

  // Trigger 1 — new user registered: notify owner (fire-and-forget, never breaks signup)
  try {
    const { sendFcmToOwner } = await import('@/lib/fcm/send')
    const { FCM_MESSAGES } = await import('@/lib/fcm/messages')
    const newUserName = user.displayName || metadata.display_name || email.split('@')[0]
    sendFcmToOwner(
      FCM_MESSAGES.NEW_USER_REGISTERED(newUserName, email),
      undefined,
      'NEW_USER_REGISTERED',
      '/admin'
    ).catch(() => {})
  } catch {
    // FCM must never break signup
  }

  const redirectTarget = getSafeRedirect(formData.get('redirect') as string, '/workspace')
  revalidatePath('/', 'layout')
  redirect(redirectTarget)
}

export async function login(_prevState: { error?: string; success?: string; email?: string } | undefined, formData: FormData) {
  const email = formData.get('email') as string
  const password = formData.get('password') as string

  if (!email || !password) {
    return { email, error: pick(await getServerLang(), 'Email and password are required', 'البريد الإلكتروني وكلمة المرور مطلوبان') }
  }

  if (!(await ipOk('login')) || !actionAllowed(email)) {
    return { email, error: pick(await getServerLang(), 'Too many attempts. Please try again later.', 'محاولات كثيرة. حاول مرة أخرى لاحقاً.') }
  }

  const user = await getUserByEmail(email)
  if (!user || !user.passwordHash) {
    securityLog('login_failed', { reason: 'no_user', email: email.toLowerCase().slice(0, 3) + '***' })
    return { email, error: pick(await getServerLang(), 'Invalid email or password', 'البريد الإلكتروني أو كلمة المرور غير صحيحة') }
  }

  if (user.suspendedAt) {
    securityLog('login_failed', { reason: 'suspended', userId: user.id })
    return { email, error: pick(await getServerLang(), 'This account has been suspended. Contact support.', 'هذا الحساب موقوف. تواصل مع الدعم.') }
  }

  const valid = await verifyPassword(password, user.passwordHash)
  if (!valid) {
    securityLog('login_failed', { reason: 'bad_password', userId: user.id })
    return { email, error: pick(await getServerLang(), 'Invalid email or password', 'البريد الإلكتروني أو كلمة المرور غير صحيحة') }
  }

  const admin = !!user.isAdmin || (await isAdminUser(user.id))

  const token = await createSession(user.id)
  await setSessionCookie(token, admin)

  if (admin) {
    revalidatePath('/', 'layout')
    redirect('/admin')
  }

  const redirectTarget = getSafeRedirect(formData.get('redirect') as string, '/workspace/overview')
  revalidatePath('/', 'layout')
  redirect(redirectTarget)
}

export async function resetPassword(_prevState: { error?: string; success?: string } | undefined, formData: FormData) {
  const email = formData.get('email') as string

  if (!email) {
    return { error: pick(await getServerLang(), 'Email is required', 'البريد الإلكتروني مطلوب') }
  }

  if (!(await ipOk('reset')) || !actionAllowed(email)) {
    return { error: pick(await getServerLang(), 'Too many attempts. Please try again later.', 'محاولات كثيرة. حاول مرة أخرى لاحقاً.') }
  }

  const resetToken = await createPasswordResetToken(email)

  const resetUser = await getUserByEmail(email)
  if (resetUser) {
    try {
      const { sendResetPassword } = await import('@/lib/resend/send')
      const name = resetUser.displayName || email.split('@')[0]
      await sendResetPassword(email, name, `${getAppUrl()}/update-password?token=${resetToken}`)
    } catch (err) {
      console.error('[email] reset-password email failed:', err)
    }
  }

  return { success: pick(await getServerLang(), 'Check your email for the reset link', 'تحقق من بريدك الإلكتروني للحصول على رابط إعادة التعيين') }
}

export async function updatePassword(_prevState: { error?: string; success?: string } | undefined, formData: FormData) {
  const password = formData.get('password') as string
  const token = formData.get('token') as string

  if (!password || password.length < 6) {
    return { error: pick(await getServerLang(), 'Password must be at least 6 characters', 'يجب أن تكون كلمة المرور 6 أحرف على الأقل') }
  }

  const userId = await validatePasswordResetToken(token)
  if (!userId) {
    return { error: pick(await getServerLang(), 'Invalid or expired reset token', 'رمز إعادة التعيين غير صالح أو منتهي الصلاحية') }
  }

  await updateUserPassword(userId, password)
  await deletePasswordResetToken(token)

  redirect('/login?reset=success')
}

export async function signout() {
  const cookieStore = await cookies()
  const token = cookieStore.get(SESSION_COOKIE)?.value
  if (token) await deleteSession(token)
  await clearSessionCookie()
  redirect('/login')
}
