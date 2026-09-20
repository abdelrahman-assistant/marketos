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
  // /logo-mark.png, /hero.jpeg, /opengraph.png). Otherwise the subdomain
  // rewrite below turns them into /u/<host>/... and they 404 whenever the
  // Host header isn't exactly the base domain (127.0.0.1, LAN IP, alias).
  if (/\.[a-zA-Z0-9]+$/.test(pathname)) {
    return NextResponse.next()
  }

  const hostname = request.headers.get('host') || ''

  // Subdomain routing for portfolios
  // Example: username.portfoliohub.com -> /u/username
  const isLocalhost = hostname.includes('localhost') || hostname.includes('127.0.0.1')
  const baseDomain = process.env.NEXT_PUBLIC_APP_URL ? new URL(process.env.NEXT_PUBLIC_APP_URL).host : (isLocalhost ? 'localhost:3000' : 'portfoliohub.com')
  
  // Extract subdomain if it exists and is not 'www' or the base domain itself
  if (hostname !== baseDomain && hostname !== `www.${baseDomain}` && !pathname.startsWith('/api') && !pathname.startsWith('/_next')) {
    const subdomain = hostname.replace(`.${baseDomain}`, '')
    // Rewrite to /u/[subdomain]
    return NextResponse.rewrite(new URL(`/u/${subdomain}${pathname === '/' ? '' : pathname}`, request.url))
  }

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
