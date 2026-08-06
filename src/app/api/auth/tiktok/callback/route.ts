import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { exchangeCodeForToken } from '@/lib/tiktok/oauth'
import { getUserProfile } from '@/lib/tiktok/client'
import { storeConnectedAccount } from '@/lib/actions/publishing'

const STATE_REGEX = /^[a-f0-9]{32}$/i
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function isValidCode(code: string): boolean {
  return typeof code === 'string' && code.length > 0 && code.length <= 2048 && /^[A-Za-z0-9_\-%]+$/.test(code)
}

function isValidState(state: string): boolean {
  return STATE_REGEX.test(state)
}

function isValidWorkspaceId(id: string): boolean {
  return UUID_REGEX.test(id)
}

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get('code') || ''
  const errorParam = request.nextUrl.searchParams.get('error')
  const returnedState = request.nextUrl.searchParams.get('state') || ''

  if (errorParam && errorParam.length > 1024) {
    return NextResponse.redirect(new URL('/settings?tiktok=error', request.url))
  }

  const storedState = request.cookies.get('tiktok_oauth_state')?.value || ''
  const workspaceId = request.cookies.get('tiktok_workspace_id')?.value || ''

  if (errorParam) {
    return NextResponse.redirect(new URL('/settings?tiktok=error', request.url))
  }

  if (!isValidCode(code) || !isValidWorkspaceId(workspaceId)) {
    return NextResponse.redirect(new URL('/settings?tiktok=error', request.url))
  }

  if (!isValidState(returnedState) || returnedState !== storedState) {
    return NextResponse.redirect(new URL('/settings?tiktok=error', request.url))
  }

  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.redirect(new URL('/settings?tiktok=error', request.url))
  }

  const { data: workspace } = await supabase
    .from('workspaces')
    .select('owner_id')
    .eq('id', workspaceId)
    .single()

  if (!workspace || workspace.owner_id !== user.id) {
    return NextResponse.redirect(new URL('/settings?tiktok=error', request.url))
  }

  try {
    const redirectUri = `${request.nextUrl.origin}/api/auth/tiktok/callback`

    const { access_token, refresh_token, expires_in } = await exchangeCodeForToken(code, redirectUri)

    const profile = await getUserProfile(access_token)
    if (!profile) {
      return NextResponse.redirect(new URL('/settings?tiktok=error', request.url))
    }

    const expiresAt = expires_in ? new Date(Date.now() + expires_in * 1000).toISOString() : null

    await storeConnectedAccount({
      workspace_id: workspaceId,
      platform: 'tiktok',
      account_name: profile.display_name
        ? `${profile.display_name} (@${profile.username})`
        : `@${profile.username}`,
      account_id: profile.open_id,
      access_token,
      token_expires_at: expiresAt,
      refresh_token: refresh_token || null,
    })

    const response = NextResponse.redirect(new URL('/settings?tiktok=connected', request.url))
    response.cookies.delete('tiktok_oauth_state')
    response.cookies.delete('tiktok_workspace_id')
    return response
  } catch (err) {
    console.error('TikTok OAuth callback error:', err)
    return NextResponse.redirect(new URL('/settings?tiktok=error', request.url))
  }
}