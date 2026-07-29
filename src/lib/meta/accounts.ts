import type { MetaPage, MetaPagesResponse, InstagramAccount, AccountInfo } from './types'

const API_VERSION = process.env.META_API_VERSION || 'v22.0'
const GRAPH_URL = `https://graph.facebook.com/${API_VERSION}`

export async function getUserPages(userAccessToken: string): Promise<MetaPage[]> {
  const res = await fetch(`${GRAPH_URL}/me/accounts?access_token=${userAccessToken}`)

  if (!res.ok) {
    const text = await res.text()
    throw new Error(`Meta pages fetch failed (${res.status}): ${text}`)
  }

  const data: MetaPagesResponse = await res.json()
  return data.data || []
}

export async function getPageInstagramAccount(pageId: string, pageAccessToken: string): Promise<InstagramAccount | null> {
  const res = await fetch(
    `${GRAPH_URL}/${pageId}?fields=instagram_business_account{id,username,name,profile_picture_url}&access_token=${pageAccessToken}`,
  )

  if (!res.ok) return null

  const data = await res.json()
  return data.instagram_business_account || null
}

export async function getAllAccounts(userAccessToken: string): Promise<AccountInfo[]> {
  const pages = await getUserPages(userAccessToken)
  const accounts: AccountInfo[] = pages.map((p) => ({
    id: p.id,
    name: p.name,
    platform: 'facebook' as const,
    accessToken: p.access_token,
  }))

  for (const page of pages) {
    const ig = await getPageInstagramAccount(page.id, page.access_token)
    if (ig) {
      accounts.push({
        id: ig.id,
        name: ig.name || ig.username,
        platform: 'instagram' as const,
        accessToken: page.access_token,
        picture: ig.profile_picture_url,
        instagramBusinessAccount: ig,
      })
    }
  }

  return accounts
}
