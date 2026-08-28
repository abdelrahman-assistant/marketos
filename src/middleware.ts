import { NextResponse, type NextRequest } from 'next/server'

const SESSION_COOKIE = process.env.SESSION_COOKIE_NAME || 'session_token'

// User-facing routes an admin should be kept out of. /admin is the exception.
const ADMIN_REDIRECT_PREFIXES = [
  '/workspace',
  '/analytics',
  '/calendar',
  '/content',
  '/plans',
  '/settings',
  '/strategy',
  '/swot',
  '/media',
  '/publishing',
  '/planning',
]

function isUserFacing(pathname: string): boolean {
  if (pathname === '/') return true
  return ADMIN_REDIRECT_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  )
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Never redirect away from the admin panel (prevents loops).
  if (pathname === '/admin') {
    return NextResponse.next()
  }

  const response = NextResponse.next({ request })

  const sessionToken = request.cookies.get(SESSION_COOKIE)?.value
  if (!sessionToken) {
    return response
  }

  // Admin flag is mirrored from the session at login time.
  const isAdmin = request.cookies.get('is_admin')?.value === '1'
  if (!isAdmin) {
    return response
  }

  // Admins are not shown user-facing surfaces.
  if (isUserFacing(pathname)) {
    return NextResponse.redirect(new URL('/admin', request.url))
  }

  return response
}

export const config = {
  matcher: [
    '/',
    '/admin/:path*',
    '/workspace/:path*',
    '/analytics/:path*',
    '/calendar/:path*',
    '/content/:path*',
    '/plans/:path*',
    '/settings/:path*',
    '/strategy/:path*',
    '/swot/:path*',
    '/media/:path*',
    '/publishing/:path*',
    '/planning/:path*',
  ],
}
