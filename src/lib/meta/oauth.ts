import type { MetaTokenResponse } from './types'
import { fetchWithTimeout } from './errors'

const API_VERSION = process.env.META_API_VERSION || 'v22.0'
const GRAPH_URL = `https://graph.facebook.com/${API_VERSION}`
const OAUTH_URL = `https://www.facebook.com/${API_VERSION}/dialog/oauth`

function getAppCredentials() {
  const appId = process.env.META_APP_ID
  const appSecret = process.env.META_APP_SECRET
  if (!appId || !appSecret) {
    const missing = [appId ? null : 'META_APP_ID', appSecret ? null : 'META_APP_SECRET'].filter(Boolean).join(' and ')
    throw new Error(`Missing Meta app credentials: ${missing} not set in the server environment. Set them in your .env / deployment environment.`)
  }
  return { appId, appSecret }
}

export function getAuthorizationUrl(redirectUri: string, state: string): string {
  const { appId } = getAppCredentials()
  const params = new URLSearchParams({
    client_id: appId,
    redirect_uri: redirectUri,
    state,
    scope: 'pages_show_list,pages_manage_posts,instagram_business_basic,instagram_business_content_publish',
    response_type: 'code',
  })
  return `${OAUTH_URL}?${params.toString()}`
}

export async function exchangeCodeForToken(code: string, redirectUri: string): Promise<MetaTokenResponse> {
  const { appId, appSecret } = getAppCredentials()

  const params = new URLSearchParams({
    client_id: appId,
    client_secret: appSecret,
    grant_type: 'authorization_code',
    redirect_uri: redirectUri,
    code,
  })

  const res = await fetchWithTimeout(`${GRAPH_URL}/oauth/access_token?${params.toString()}`)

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
  const { appId, appSecret } = getAppCredentials()

  const params = new URLSearchParams({
    grant_type: 'fb_exchange_token',
    client_id: appId,
    client_secret: appSecret,
    fb_exchange_token: token,
  })

  const res = await fetchWithTimeout(`${GRAPH_URL}/oauth/access_token?${params.toString()}`)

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
