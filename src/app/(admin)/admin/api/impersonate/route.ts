import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { impersonateUser } from '@/lib/actions/admin'
import { getCurrentUser, isAdminUser } from '@/lib/auth'

const SESSION_COOKIE = process.env.SESSION_COOKIE_NAME || 'session_token'
const IMPERSONATOR_COOKIE = 'impersonator_token'

export async function POST(req: NextRequest) {
  try {
    const cookieStore = await cookies()
    const adminToken = cookieStore.get(SESSION_COOKIE)?.value
    if (!adminToken) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const adminUser = await getCurrentUser()
    if (!adminUser || !(await isAdminUser(adminUser.id))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const { userId } = (await req.json()) as { userId?: string }
    if (!userId) return NextResponse.json({ error: 'userId required' }, { status: 400 })

    const result = await impersonateUser(userId)
    if (result.error || !result.token) {
      return NextResponse.json({ error: result.error || 'Failed' }, { status: 400 })
    }

    const secure = process.env.NODE_ENV === 'production'
    const res = NextResponse.json({ ok: true })
    res.cookies.set(IMPERSONATOR_COOKIE, adminToken, { httpOnly: true, sameSite: 'lax', path: '/', secure, maxAge: 60 * 60 })
    res.cookies.set(SESSION_COOKIE, result.token, { httpOnly: true, sameSite: 'lax', path: '/', secure, maxAge: 60 * 60 })
    res.cookies.set('is_admin', '0', { httpOnly: false, sameSite: 'lax', path: '/', secure, maxAge: 60 * 60 })
    return res
  } catch (err) {
    console.error('impersonate failed:', err)
    return NextResponse.json({ error: 'Internal error' }, { status: 500 })
  }
}
