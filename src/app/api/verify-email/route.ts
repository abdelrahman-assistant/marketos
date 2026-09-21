import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { validateEmailVerificationToken, verifyUserEmail } from '@/lib/auth'
import { getAppUrl } from '@/lib/urls'

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get('token') || ''
  const siteUrl = getAppUrl()

  if (!token) {
    return NextResponse.redirect(`${siteUrl}/login`)
  }

  const userId = await validateEmailVerificationToken(token)
  if (!userId) {
    return NextResponse.redirect(`${siteUrl}/login`)
  }

  await verifyUserEmail(userId)

  // Welcome email (never break verification on failure)
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { email: true, displayName: true },
    })
    if (user?.email) {
      const { sendWelcomeEmail } = await import('@/lib/resend/send')
      const name = user.displayName || user.email.split('@')[0]
      await sendWelcomeEmail(user.email, name, `${siteUrl}/profile/builder`)
    }
  } catch (err) {
    console.error('[email] welcome email failed:', err)
  }

  return NextResponse.redirect(`${siteUrl}/workspace?verified=true`)
}
