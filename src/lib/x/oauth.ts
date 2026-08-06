import { xFetchWithTimeout } from './errors'
import type { XTokenResponse } from './types'

const API_URL = 'https://api.x.com'
const AUTHORIZE_URL = 'https://x.com/i/oauth2/authorize'
const SCOPES = ['tweet.read', 'tweet.write', 'users.read', 'offline.access']

export const X_PLATFORM = 'x'

function getClientCredentials() {
  const clientId = process.env.X_CLIENT_ID
  const clientSecret = process.env.X_CLIENT_SECRET
  if (!clientId) throw new Error('X_CLIENT_ID must be set')
  return { clientId, clientSecret }
}

function basicAuthHeader(clientId: string, clientSecret: string | undefined): string {
  return `Basic ${Buffer.from(`${clientId}:${clientSecret || ''}`).toString('base64')}`
}

export function generateCodeVerifier(): string {
  return Buffer.from(crypto.getRandomValues(new Uint8Array(48))).toString('base64url')
}

export async function generateCodeChallenge(verifier: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))
  return Buffer.from(digest).toString('base64url')
}

export function getAuthorizationUrl(redirectUri: string, state: string, codeChallenge: string): string {
  const { clientId } = getClientCredentials()
  const params = new URLSearchParams({
    response_type: 'code',
    client_id: clientId,
    redirect_uri: redirectUri,
    scope: SCOPES.join(' '),
    state,
    code_challenge: codeChallenge,
    code_challenge_method: 'S256',
  })
  return `${AUTHORIZE_URL}?${params.toString()}`
}

export async function exchangeCodeForToken(code: string, redirectUri: string, codeVerifier: string): Promise<XTokenResponse> {
  const { clientId, clientSecret } = getClientCredentials()

  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    code,
    redirect_uri: redirectUri,
    code_verifier: codeVerifier,
    client_id: clientId,
  })

  const res = await xFetchWithTimeout(`${API_URL}/2/oauth2/token`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Authorization: basicAuthHeader(clientId, clientSecret),
    },
    body: body.toString(),
  })

  if (!res.ok) {
    const text = await res.text()
    throw new Error(`X token exchange failed (${res.status}): ${text.slice(0, 300)}`)
  }

  return res.json()
}

export async function refreshAccessToken(refreshToken: string): Promise<XTokenResponse> {
  const { clientId, clientSecret } = getClientCredentials()

  const body = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: refreshToken,
    client_id: clientId,
  })

  const res = await xFetchWithTimeout(`${API_URL}/2/oauth2/token`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Authorization: basicAuthHeader(clientId, clientSecret),
    },
    body: body.toString(),
  })

  if (!res.ok) {
    const text = await res.text()
    throw new Error(`X token refresh failed (${res.status}): ${text.slice(0, 300)}`)
  }

  return res.json()
}

export async function revokeXToken(accessToken: string): Promise<void> {
  const { clientId, clientSecret } = getClientCredentials()

  const body = new URLSearchParams({
    token: accessToken,
    client_id: clientId,
  })

  const res = await xFetchWithTimeout(`${API_URL}/2/oauth2/revoke`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Authorization: basicAuthHeader(clientId, clientSecret),
    },
    body: body.toString(),
  })

  if (!res.ok) {
    const text = await res.text()
    throw new Error(`X token revocation failed (${res.status}): ${text.slice(0, 300)}`)
  }
}
