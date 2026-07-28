const META_API_VERSION = process.env.META_API_VERSION || 'v22.0'
const META_GRAPH_URL = `https://graph.facebook.com/${META_API_VERSION}`
const META_OAUTH_URL = `https://www.facebook.com/${META_API_VERSION}/dialog/oauth`

export async function exchangeCodeForToken(code: string, redirectUri: string) {
  const appId = process.env.META_APP_ID
  const appSecret = process.env.META_APP_SECRET

  if (!appId || !appSecret) {
    throw new Error('META_APP_ID and META_APP_SECRET must be set')
  }

  const res = await fetch(`${META_GRAPH_URL}/oauth/access_token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_id: appId,
      client_secret: appSecret,
      redirect_uri: redirectUri,
      code,
    }),
  })

  if (!res.ok) {
    const text = await res.text()
    throw new Error(`Meta token exchange failed (${res.status}): ${text}`)
  }

  return res.json() as Promise<{ access_token: string }>
}

export async function exchangeShortLivedForLongLived(shortLivedToken: string) {
  const appId = process.env.META_APP_ID
  const appSecret = process.env.META_APP_SECRET

  const res = await fetch(
    `${META_GRAPH_URL}/oauth/access_token?grant_type=fb_exchange_token&client_id=${appId}&client_secret=${appSecret}&fb_exchange_token=${shortLivedToken}`,
  )

  if (!res.ok) {
    const text = await res.text()
    throw new Error(`Meta token exchange failed (${res.status}): ${text}`)
  }

  return res.json() as Promise<{ access_token: string; expires_in: number }>
}

export async function getPages(userAccessToken: string) {
  const res = await fetch(`${META_GRAPH_URL}/me/accounts?access_token=${userAccessToken}`)

  if (!res.ok) {
    const text = await res.text()
    throw new Error(`Meta pages fetch failed (${res.status}): ${text}`)
  }

  const data = await res.json() as { data: { id: string; name: string; access_token: string }[] }

  return data.data || []
}

export async function createPost(pageId: string, pageAccessToken: string, message: string) {
  const res = await fetch(`${META_GRAPH_URL}/${pageId}/feed`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, access_token: pageAccessToken }),
  })

  if (!res.ok) {
    const text = await res.text()
    throw new Error(`Meta post creation failed (${res.status}): ${text}`)
  }

  return res.json() as Promise<{ id: string }>
}

export function getPostUrl(pageId: string, postId: string) {
  return `https://facebook.com/${pageId}/posts/${postId}`
}
