import { tiktokFetchWithTimeout } from './errors'
import type { TikTokTokenResponse } from './types'

const TOKEN_URL = 'https://open.tiktokapis.com/v2/oauth/token/'
const REVOKE_URL = 'https://open.tiktokapis.com/v2/oauth/revoke/'
const AUTHORIZE_URL = 'https://www.tiktok.com/v2/auth/authorize/'
const SCOPES = ['user.info.basic', 'video.upload', 'video.publish']

export const TIKTOK_PLATFORM = 'tiktok'

function getClientCredentials() {
  const clientKey = process.env.TIKTOK_CLIENT_KEY
  const clientSecret = process.env.TIKTOK_CLIENT_SECRET
  if (!clientKey || !clientSecret) {
    throw new Error('TIKTOK_CLIENT_KEY and TIKTOK_CLIENT_SECRET must be set')
  }
  return { clientKey, clientSecret }
}

export function getAuthorizationUrl(redirectUri: string, state: string): string {
  const { clientKey } = getClientCredentials()

  const params = new URLSearchParams({
    client_key: clientKey,
    response_type: 'code',
    scope: SCOPES.join(','),
    redirect_uri: redirectUri,
    state,
  })

  return `${AUTHORIZE_URL}?${params.toString()}`
}

async function tokenRequest(params: Record<string, string>): Promise<TikTokTokenResponse> {
  const { clientKey, clientSecret } = getClientCredentials()

  const body = new URLSearchParams({
    client_key: clientKey,
    client_secret: clientSecret,
    ...params,
  })

  const res = await tiktokFetchWithTimeout(TOKEN_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: body.toString(),
  })

  if (!res.ok) {
    const text = await res.text()
    throw new Error(`TikTok token request failed (${res.status}): ${text.slice(0, 300)}`)
  }

  return res.json()
}

export async function exchangeCodeForToken(code: string, redirectUri: string): Promise<TikTokTokenResponse> {
  return tokenRequest({
    grant_type: 'authorization_code',
    code,
    redirect_uri: redirectUri,
  })
}

export async function refreshAccessToken(refreshToken: string): Promise<TikTokTokenResponse> {
  return tokenRequest({
    grant_type: 'refresh_token',
    refresh_token: refreshToken,
  })
}

export async function revokeTikTokToken(token: string): Promise<void> {
  const { clientKey, clientSecret } = getClientCredentials()

  const body = new URLSearchParams({
    client_key: clientKey,
    client_secret: clientSecret,
    token,
  })

  const res = await tiktokFetchWithTimeout(REVOKE_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: body.toString(),
  })

  if (!res.ok) {
    const text = await res.text()
    throw new Error(`TikTok token revocation failed (${res.status}): ${text.slice(0, 300)}`)
  }
}