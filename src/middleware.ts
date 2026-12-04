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

  // Never rewrite/redirect static files (public/ assets like
  // /logo-mark.png, /hero.jpeg, /opengraph.png).
  if (/\.[a-zA-Z0-9]+$/.test(pathname)) {
    return NextResponse.next()
  }

  // Never redirect away from the admin panel (prevents loops).
  if (pathname === '/admin') {
    return NextResponse.next()
  }

  // Client share links stay reachable by URL but out of search engines.
  // They are not in the sitemap; this header covers the page response itself.
  if (pathname === '/share' || pathname.startsWith('/share/')) {
    const shareResponse = NextResponse.next({ request })
    shareResponse.headers.set('X-Robots-Tag', 'noindex, nofollow')
    return shareResponse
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
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico, sitemap.xml, robots.txt (metadata files)
     */
    '/((?!api|_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt).*)',
  ],
}
