import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import crypto from 'crypto'
import { getAuthorizationUrl } from '@/lib/tiktok/oauth'

export async function GET(request: NextRequest) {
  const workspaceId = request.nextUrl.searchParams.get('workspace_id')

  if (!workspaceId) {
    return new Response('Missing workspace_id', { status: 400 })
  }

  const csrfState = crypto.randomBytes(16).toString('hex')
  const redirectUri = `${request.nextUrl.origin}/api/auth/tiktok/callback`
  const authUrl = getAuthorizationUrl(redirectUri, csrfState)

  const response = NextResponse.redirect(authUrl)

  const baseCookie = {
    httpOnly: true,
    secure: true,
    sameSite: 'lax' as const,
    path: '/',
    maxAge: 60 * 10,
  }

  response.cookies.set('tiktok_oauth_state', csrfState, baseCookie)
  response.cookies.set('tiktok_workspace_id', workspaceId, baseCookie)

  return response
}