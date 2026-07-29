import type { FacebookPostResponse, InstagramMediaResponse, PublishResult } from './types'

const API_VERSION = process.env.META_API_VERSION || 'v22.0'
const GRAPH_URL = `https://graph.facebook.com/${API_VERSION}`

export async function publishToFacebook(
  pageId: string,
  pageAccessToken: string,
  message: string,
  mediaUrls?: string[],
): Promise<PublishResult> {
  try {
    let postId: string

    if (mediaUrls && mediaUrls.length > 0) {
      const res = await fetch(`${GRAPH_URL}/${pageId}/feed`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message,
          attached_media: mediaUrls.map((url) => ({ media_fbid: url })),
          access_token: pageAccessToken,
        }),
      })

      if (!res.ok) {
        const text = await res.text()
        return { success: false, error: `Facebook post failed (${res.status}): ${text}` }
      }

      const data: FacebookPostResponse = await res.json()
      postId = data.id
    } else {
      const res = await fetch(`${GRAPH_URL}/${pageId}/feed`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, access_token: pageAccessToken }),
      })

      if (!res.ok) {
        const text = await res.text()
        return { success: false, error: `Facebook post failed (${res.status}): ${text}` }
      }

      const data: FacebookPostResponse = await res.json()
      postId = data.id
    }

    return { success: true, postId, postUrl: getFacebookPostUrl(pageId, postId) }
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : 'Unknown Facebook publish error' }
  }
}

export async function publishToInstagram(
  instagramAccountId: string,
  pageAccessToken: string,
  caption: string,
  mediaUrl?: string,
  mediaType?: 'IMAGE' | 'VIDEO' | 'REELS',
): Promise<PublishResult> {
  try {
    if (!mediaUrl) {
      return { success: false, error: 'Instagram requires media (image or video) to publish' }
    }

    const body: Record<string, unknown> = {
      image_url: mediaUrl,
      caption,
      access_token: pageAccessToken,
    }
    if (mediaType) body.media_type = mediaType

    const containerRes = await fetch(`${GRAPH_URL}/${instagramAccountId}/media`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })

    if (!containerRes.ok) {
      const text = await containerRes.text()
      return { success: false, error: `Instagram container creation failed (${containerRes.status}): ${text}` }
    }

    const container: InstagramMediaResponse = await containerRes.json()

    const publishRes = await fetch(`${GRAPH_URL}/${instagramAccountId}/media_publish`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ creation_id: container.id, access_token: pageAccessToken }),
    })

    if (!publishRes.ok) {
      const text = await publishRes.text()
      return { success: false, error: `Instagram publish failed (${publishRes.status}): ${text}` }
    }

    const result: InstagramMediaResponse = await publishRes.json()
    return { success: true, postId: result.id, postUrl: `https://instagram.com/p/${result.id}/` }
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : 'Unknown Instagram publish error' }
  }
}

export async function getPostStatus(postId: string, accessToken: string): Promise<{ status: string; error?: string }> {
  try {
    const res = await fetch(`${GRAPH_URL}/${postId}?fields=status,error&access_token=${accessToken}`)

    if (!res.ok) {
      return { status: 'unknown', error: `Failed to check status (${res.status})` }
    }

    const data = await res.json()
    return { status: data.status || 'published', error: data.error?.message }
  } catch (err) {
    return { status: 'unknown', error: err instanceof Error ? err.message : 'Unknown error' }
  }
}

export function getFacebookPostUrl(pageId: string, postId: string): string {
  return `https://facebook.com/${pageId}/posts/${postId}`
}
