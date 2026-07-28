import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import crypto from 'crypto'

export async function GET(request: NextRequest) {
  const workspaceId = request.nextUrl.searchParams.get('workspace_id')
  const platform = request.nextUrl.searchParams.get('platform') || 'facebook'

  if (!workspaceId) {
    return new Response('Missing workspace_id', { status: 400 })
  }

  const appId = process.env.META_APP_ID
  if (!appId) {
    return new Response('META_APP_ID not configured', { status: 500 })
  }

  const csrfState = crypto.randomBytes(16).toString('hex')
  const redirectUri = `${request.nextUrl.origin}/api/auth/meta/callback`

  const apiVersion = process.env.META_API_VERSION || 'v22.0'
  const response = NextResponse.redirect(
    `https://www.facebook.com/${apiVersion}/dialog/oauth?client_id=${appId}&redirect_uri=${encodeURIComponent(redirectUri)}&scope=pages_show_list,pages_manage_posts,publish_video&state=${csrfState}`,
  )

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
