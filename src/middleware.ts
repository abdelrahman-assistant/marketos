import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY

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
  '/notifications',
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

  let response = NextResponse.next({ request })

  if (!SUPABASE_URL || !PUBLISHABLE_KEY || !SERVICE_ROLE_KEY) {
    return response
  }

  const supabase = createServerClient(SUPABASE_URL, PUBLISHABLE_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
        response = NextResponse.next({ request })
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        )
      },
    },
  })

  const {
    data: { user },
  } = await supabase.auth.getUser()

  // Not authenticated: let the pages handle auth (e.g. redirect to /login).
  if (!user) {
    return response
  }

  // Admin check mirrors isAdminUser: profiles.is_admin OR user_metadata.is_admin.
  const serviceClient = createSupabaseClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  })
  const { data: profile } = await serviceClient
    .from('profiles')
    .select('is_admin')
    .eq('id', user.id)
    .maybeSingle()
  const isAdmin =
    profile?.is_admin === true || (user.user_metadata?.is_admin as unknown) === true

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
    '/notifications/:path*',
    '/planning/:path*',
  ],
}
