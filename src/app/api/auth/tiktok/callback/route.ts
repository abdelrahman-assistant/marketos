import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { exchangeCodeForToken } from '@/lib/tiktok/oauth'
import { getUserProfile } from '@/lib/tiktok/client'
import { prisma } from '@/lib/prisma'
import { encryptToken } from '@/lib/crypto'
import { getCurrentUser } from '@/lib/auth'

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

  const user = await getCurrentUser()
  if (!user) {
    return NextResponse.redirect(new URL('/settings?tiktok=error', request.url))
  }

  const workspace = await prisma.workspace.findUnique({
    where: { id: workspaceId },
    select: { ownerId: true },
  })

  if (!workspace || workspace.ownerId !== user.id) {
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

    await prisma.connectedAccount.upsert({
      where: { platform_accountId: { platform: 'tiktok', accountId: profile.open_id } },
      create: {
        workspaceId,
        userId: user.id,
        platform: 'tiktok',
        accountName: profile.display_name
          ? `${profile.display_name} (@${profile.username})`
          : `@${profile.username}`,
        accountId: profile.open_id,
        accessToken: encryptToken(access_token),
        refreshToken: refresh_token ? encryptToken(refresh_token) : null,
        tokenExpiresAt: expiresAt ? new Date(expiresAt) : null,
        status: 'connected',
      },
      update: {
        accessToken: encryptToken(access_token),
        refreshToken: refresh_token ? encryptToken(refresh_token) : null,
        tokenExpiresAt: expiresAt ? new Date(expiresAt) : null,
        status: 'connected',
        updatedAt: new Date(),
      },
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
