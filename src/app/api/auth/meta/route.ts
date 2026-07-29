import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import crypto from 'crypto'
import { getAuthorizationUrl } from '@/lib/meta/oauth'

export async function GET(request: NextRequest) {
  const workspaceId = request.nextUrl.searchParams.get('workspace_id')
  const platform = request.nextUrl.searchParams.get('platform') || 'facebook'

  if (!workspaceId) {
    return new Response('Missing workspace_id', { status: 400 })
  }

  const csrfState = crypto.randomBytes(16).toString('hex')
  const redirectUri = `${request.nextUrl.origin}/api/auth/meta/callback`
  const authUrl = getAuthorizationUrl(redirectUri, csrfState)

  const response = NextResponse.redirect(authUrl)

  response.cookies.set('meta_oauth_state', csrfState, {
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 10,
  })

  response.cookies.set('meta_workspace_id', workspaceId, {
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 10,
  })

  response.cookies.set('meta_platform', platform, {
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 10,
  })

  return response
}
