import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { validateSession, deleteSession } from '@/lib/auth'

const SESSION_COOKIE = process.env.SESSION_COOKIE_NAME || 'session_token'
const IMPERSONATOR_COOKIE = 'impersonator_token'

export async function POST() {
  const cookieStore = await cookies()
  const adminToken = cookieStore.get(IMPERSONATOR_COOKIE)?.value
  const currentToken = cookieStore.get(SESSION_COOKIE)?.value
  const secure = process.env.NODE_ENV === 'production'
  const res = NextResponse.json({ ok: true })

  if (adminToken) {
    // Validate the original admin session is still valid before restoring it.
    const sessionUser = await validateSession(adminToken).catch(() => null)
    const isAdmin = !!(sessionUser && (sessionUser as { isAdmin?: boolean }).isAdmin)
    if (isAdmin) {
      if (currentToken && currentToken !== adminToken) {
        await deleteSession(currentToken).catch(() => {})
      }
      res.cookies.set(SESSION_COOKIE, adminToken, { httpOnly: true, sameSite: 'lax', path: '/', secure })
      res.cookies.set('is_admin', '1', { httpOnly: false, sameSite: 'lax', path: '/', secure })
    }
  }
  res.cookies.set(IMPERSONATOR_COOKIE, '', { httpOnly: true, sameSite: 'lax', path: '/', secure, maxAge: 0 })
  return res
}
