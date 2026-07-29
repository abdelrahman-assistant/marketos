import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { exchangeCodeForToken, exchangeShortLivedForLongLived, getUserPages as getPages } from '@/lib/meta/client'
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

    const { access_token: longLived, expires_in } = await exchangeShortLivedForLongLived(shortLived)

    const accounts = await getPages(longLived)

    if (accounts.length === 0) {
      return NextResponse.redirect(new URL('/settings?meta=nopages', request.url))
    }

    const expiresAt = expires_in ? new Date(Date.now() + expires_in * 1000).toISOString() : null
    const account = accounts[0]

    await storeConnectedAccount({
      workspace_id: workspaceId,
      platform,
      account_name: account.name,
      account_id: account.id,
      access_token: account.access_token,
      token_expires_at: expiresAt,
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
