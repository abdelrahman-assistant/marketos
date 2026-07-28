import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { exchangeCodeForToken, exchangeShortLivedForLongLived, getPages } from '@/lib/meta/client'
import { storeConnectedAccount } from '@/lib/actions/publishing'

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get('code')
  const errorParam = request.nextUrl.searchParams.get('error')
  const returnedState = request.nextUrl.searchParams.get('state')

  const storedState = request.cookies.get('meta_oauth_state')?.value
  const workspaceId = request.cookies.get('meta_workspace_id')?.value
  const platform = (request.cookies.get('meta_platform')?.value || 'facebook') as 'facebook' | 'instagram'

  if (errorParam || !code || !workspaceId) {
    return NextResponse.redirect(new URL('/settings?meta=error', request.url))
  }

  if (!storedState || returnedState !== storedState) {
    return NextResponse.redirect(new URL('/settings?meta=error', request.url))
  }

  try {
    const redirectUri = `${request.nextUrl.origin}/api/auth/meta/callback`

    const { access_token: shortLived } = await exchangeCodeForToken(code, redirectUri)

    const { access_token: longLived, expires_in } = await exchangeShortLivedForLongLived(shortLived)

    const pages = await getPages(longLived)

    if (pages.length === 0) {
      return NextResponse.redirect(new URL('/settings?meta=nopages', request.url))
    }

    const page = pages[0]

    const tokenExpiresAt = new Date(Date.now() + expires_in * 1000).toISOString()

    await storeConnectedAccount({
      workspace_id: workspaceId,
      platform,
      account_name: page.name,
      account_id: page.id,
      access_token: page.access_token,
      token_expires_at: tokenExpiresAt,
    })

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
