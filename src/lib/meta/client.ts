const META_GRAPH_URL = 'https://graph.facebook.com/v19.0'

export interface MetaPage {
  id: string
  name: string
  access_token: string
}

export interface MetaUser {
  id: string
  name: string
}

export async function exchangeCodeForToken(code: string, redirectUri: string): Promise<{
  access_token: string
  expires_in: number
}> {
  const appId = process.env.META_APP_ID
  const appSecret = process.env.META_APP_SECRET

  if (!appId || !appSecret) {
    throw new Error('META_APP_ID and META_APP_SECRET must be set')
  }

  const url = `${META_GRAPH_URL}/oauth/access_token?client_id=${appId}&redirect_uri=${encodeURIComponent(redirectUri)}&client_secret=${appSecret}&code=${code}`

  const res = await fetch(url)
  const data = await res.json()

  if (data.error) {
    throw new Error(data.error.message || 'Failed to exchange code for token')
  }

  return { access_token: data.access_token, expires_in: data.expires_in }
}

export async function exchangeShortLivedForLongLived(shortLivedToken: string): Promise<{
  access_token: string
  expires_in: number
}> {
  const appId = process.env.META_APP_ID
  const appSecret = process.env.META_APP_SECRET

  if (!appId || !appSecret) {
    throw new Error('META_APP_ID and META_APP_SECRET must be set')
  }

  const url = `${META_GRAPH_URL}/oauth/access_token?grant_type=fb_exchange_token&client_id=${appId}&client_secret=${appSecret}&fb_exchange_token=${shortLivedToken}`

  const res = await fetch(url)
  const data = await res.json()

  if (data.error) {
    throw new Error(data.error.message || 'Failed to exchange for long-lived token')
  }

  return { access_token: data.access_token, expires_in: data.expires_in }
}

export async function getMe(accessToken: string): Promise<MetaUser> {
  const url = `${META_GRAPH_URL}/me?access_token=${accessToken}`

  const res = await fetch(url)
  const data = await res.json()

  if (data.error) {
    throw new Error(data.error.message || 'Failed to get user info')
  }

  return { id: data.id, name: data.name }
}

export async function getPages(accessToken: string): Promise<MetaPage[]> {
  const url = `${META_GRAPH_URL}/me/accounts?access_token=${accessToken}`

  const res = await fetch(url)
  const data = await res.json()

  if (data.error) {
    throw new Error(data.error.message || 'Failed to get pages')
  }

  return (data.data || []).map((p: { id: string; name: string; access_token: string }) => ({
    id: p.id,
    name: p.name,
    access_token: p.access_token,
  }))
}

export async function createPost(
  pageId: string,
  pageAccessToken: string,
  message: string,
): Promise<{ id: string }> {
  const url = `${META_GRAPH_URL}/${pageId}/feed`

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message,
      access_token: pageAccessToken,
    }),
  })

  const data = await res.json()

  if (data.error) {
    throw new Error(data.error.message || 'Failed to create post')
  }

  return { id: data.id }
}

export function getPostUrl(pageId: string, postId: string): string {
  return `https://www.facebook.com/${pageId}/posts/${postId}`
}
