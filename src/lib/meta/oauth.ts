import type { MetaTokenResponse } from './types'
import { fetchWithTimeout } from './errors'

const API_VERSION = process.env.META_API_VERSION || 'v22.0'
const GRAPH_URL = `https://graph.facebook.com/${API_VERSION}`
const OAUTH_URL = `https://www.facebook.com/${API_VERSION}/dialog/oauth`

function getAppCredentials() {
  const appId = process.env.META_APP_ID
  const appSecret = process.env.META_APP_SECRET
  if (!appId || !appSecret) throw new Error('META_APP_ID and META_APP_SECRET must be set')
  return { appId, appSecret }
}

export function getAuthorizationUrl(redirectUri: string, state: string): string {
  const { appId } = getAppCredentials()
  const params = new URLSearchParams({
    client_id: appId,
    redirect_uri: redirectUri,
    state,
    scope: 'pages_show_list,pages_manage_posts,publish_video,instagram_basic,instagram_content_publish',
    response_type: 'code',
  })
  return `${OAUTH_URL}?${params.toString()}`
}

export async function exchangeCodeForToken(code: string, redirectUri: string): Promise<MetaTokenResponse> {
  const { appId, appSecret } = getAppCredentials()

  const res = await fetchWithTimeout(`${GRAPH_URL}/oauth/access_token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ client_id: appId, client_secret: appSecret, redirect_uri: redirectUri, code }),
  })

  if (!res.ok) {
    const text = await res.text()
    throw new Error(`Meta token exchange failed (${res.status}): ${text}`)
  }

  return res.json()
}

export async function exchangeShortLivedForLongLived(shortLivedToken: string): Promise<MetaTokenResponse> {
  const { appId, appSecret } = getAppCredentials()

  const res = await fetchWithTimeout(
    `${GRAPH_URL}/oauth/access_token?grant_type=fb_exchange_token&client_id=${appId}&client_secret=${appSecret}&fb_exchange_token=${shortLivedToken}`,
  )

  if (!res.ok) {
    const text = await res.text()
    throw new Error(`Meta long-lived token exchange failed (${res.status}): ${text}`)
  }

  return res.json()
}

export async function refreshToken(token: string): Promise<MetaTokenResponse> {
  const res = await fetchWithTimeout(`${GRAPH_URL}/oauth/access_token?grant_type=fb_exchange_token&fb_exchange_token=${token}`)

  if (!res.ok) {
    const text = await res.text()
    throw new Error(`Meta token refresh failed (${res.status}): ${text}`)
  }

  return res.json()
}

export async function revokeToken(token: string): Promise<void> {
  const { appId } = getAppCredentials()

  const res = await fetchWithTimeout(`${GRAPH_URL}/${appId}/permissions?access_token=${token}`, {
    method: 'DELETE',
  })

  if (!res.ok) {
    const text = await res.text()
    throw new Error(`Meta token revocation failed (${res.status}): ${text}`)
  }
}
