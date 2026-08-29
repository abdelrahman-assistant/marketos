import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import bcrypt from 'bcryptjs'
import { prisma } from '@/lib/prisma'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { username, password } = body || {}

    if (!username || typeof username !== 'string' || !password || typeof password !== 'string') {
      return NextResponse.json({ error: 'البيانات غير مكتملة' }, { status: 400 })
    }

    const profile = await prisma.userProfile.findUnique({
      where: { username: username.toLowerCase().trim() },
      select: { appearance: true },
    })

    if (!profile) {
      return NextResponse.json({ error: 'البروفايل غير موجود' }, { status: 404 })
    }

    const appearance = (profile.appearance as Record<string, any>) || {}
    const passwordHash = appearance.passwordHash as string | undefined

    if (!passwordHash) {
      return NextResponse.json({ error: 'هذا البروفايل غير محمي بكلمة مرور' }, { status: 400 })
    }

    const isMatch = await bcrypt.compare(password, passwordHash)
    if (!isMatch) {
      return NextResponse.json({ error: 'كلمة المرور غير صحيحة' }, { status: 401 })
    }

    const cookieStore = await cookies()
    cookieStore.set(`portfolio_unlocked_${username.toLowerCase().trim()}`, '1', {
      httpOnly: true,
      path: '/',
      maxAge: 60 * 60 * 24, // 24 hours
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('[api/profile/unlock] Error:', error)
    return NextResponse.json({ error: 'حدث خطأ في الخادم' }, { status: 500 })
  }
}
