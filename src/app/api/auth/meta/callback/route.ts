import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { exchangeCodeForToken, exchangeShortLivedForLongLived, getUserPages as getPages, getPageInstagramAccount } from '@/lib/meta/client'
import { storeConnectedAccount } from '@/lib/actions/publishing'

const STATE_REGEX = /^[a-f0-9]{32}$/i
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const VALID_PLATFORMS = new Set(['facebook', 'instagram'])

function isValidCode(code: string): boolean {
  return typeof code === 'string' && code.length > 0 && code.length <= 512 && /^[A-Za-z0-9_\-]+$/.test(code)
}

function isValidState(state: string): boolean {
  return STATE_REGEX.test(state)
}

function isValidWorkspaceId(id: string): boolean {
  return UUID_REGEX.test(id)
}

function isValidPlatform(value: string): value is 'facebook' | 'instagram' {
  return VALID_PLATFORMS.has(value)
}

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get('code') || ''
  const errorParam = request.nextUrl.searchParams.get('error')
  const returnedState = request.nextUrl.searchParams.get('state') || ''

  if (errorParam && errorParam.length > 1024) {
    return NextResponse.redirect(new URL('/settings?meta=error', request.url))
  }

  const storedState = request.cookies.get('meta_oauth_state')?.value || ''
  const workspaceId = request.cookies.get('meta_workspace_id')?.value || ''
  const platformCookie = request.cookies.get('meta_platform')?.value || ''

  if (!isValidPlatform(platformCookie)) {
    return NextResponse.redirect(new URL('/settings?meta=error', request.url))
  }
  const platform = platformCookie

  if (errorParam) {
    return NextResponse.redirect(new URL('/settings?meta=error', request.url))
  }

  if (!isValidCode(code) || !isValidWorkspaceId(workspaceId)) {
    return NextResponse.redirect(new URL('/settings?meta=error', request.url))
  }

  if (!isValidState(returnedState) || returnedState !== storedState) {
    return NextResponse.redirect(new URL('/settings?meta=error', request.url))
  }

  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.redirect(new URL('/settings?meta=error', request.url))
  }

  const { data: workspace } = await supabase
    .from('workspaces')
    .select('owner_id')
    .eq('id', workspaceId)
    .single()

  if (!workspace || workspace.owner_id !== user.id) {
    return NextResponse.redirect(new URL('/settings?meta=error', request.url))
  }

  try {
    const redirectUri = `${request.nextUrl.origin}/api/auth/meta/callback`

    const { access_token: shortLived } = await exchangeCodeForToken(code, redirectUri)

    const { access_token: longLived, expires_in, refresh_token } = await exchangeShortLivedForLongLived(shortLived)

    const accounts = await getPages(longLived)

    if (accounts.length === 0) {
      return NextResponse.redirect(new URL('/settings?meta=nopages', request.url))
    }

    const expiresAt = expires_in ? new Date(Date.now() + expires_in * 1000).toISOString() : null

    if (platform === 'facebook') {
      for (const page of accounts) {
        await storeConnectedAccount({
          workspace_id: workspaceId,
          platform,
          account_name: page.name,
          account_id: page.id,
          access_token: page.access_token,
          token_expires_at: expiresAt,
          refresh_token: refresh_token || null,
        })
      }
    } else {
      let stored = 0
      for (const page of accounts) {
        try {
          const igAccount = await getPageInstagramAccount(page.id, page.access_token)
          if (!igAccount) continue
          await storeConnectedAccount({
            workspace_id: workspaceId,
            platform: 'instagram',
            account_name: igAccount.name || igAccount.username,
            account_id: igAccount.id,
            access_token: page.access_token,
            token_expires_at: expiresAt,
            refresh_token: refresh_token || null,
          })
          stored++
        } catch {
          // page without a linked Instagram Business account
        }
      }
      if (stored === 0) {
        return NextResponse.redirect(new URL('/settings?meta=noig', request.url))
      }
    }

    const response = NextResponse.redirect(new URL('/settings?meta=connected', request.url))
    response.cookies.delete('meta_oauth_state')
    response.cookies.delete('meta_workspace_id')
    response.cookies.delete('meta_platform')
    return response
  } catch (err) {
    console.error('Meta OAuth callback error:', err)
    return NextResponse.redirect(new URL('/settings?meta=error', request.url))
  }
}
