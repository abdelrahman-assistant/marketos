import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import crypto from 'crypto'
import { getAuthorizationUrl, generateCodeChallenge, generateCodeVerifier } from '@/lib/x/oauth'

export async function GET(request: NextRequest) {
  const workspaceId = request.nextUrl.searchParams.get('workspace_id')

  if (!workspaceId) {
    return new Response('Missing workspace_id', { status: 400 })
  }

  const csrfState = crypto.randomBytes(16).toString('hex')
  const codeVerifier = generateCodeVerifier()
  const codeChallenge = await generateCodeChallenge(codeVerifier)
  const redirectUri = `${request.nextUrl.origin}/api/auth/x/callback`
  const authUrl = getAuthorizationUrl(redirectUri, csrfState, codeChallenge)

  const response = NextResponse.redirect(authUrl)

  const baseCookie = {
    httpOnly: true,
    secure: true,
    sameSite: 'lax' as const,
    path: '/',
    maxAge: 60 * 10,
  }

  response.cookies.set('x_oauth_state', csrfState, baseCookie)
  response.cookies.set('x_workspace_id', workspaceId, baseCookie)
  response.cookies.set('x_code_verifier', codeVerifier, baseCookie)

  return response
}
