import type { FacebookPostResponse, InstagramMediaResponse, PublishResult } from './types'
import { fetchWithTimeout, parseMetaError } from './errors'

const API_VERSION = process.env.META_API_VERSION || 'v22.0'
const GRAPH_URL = `https://graph.facebook.com/${API_VERSION}`

async function handleMetaResponse(res: Response, label: string): Promise<PublishResult> {
  if (!res.ok) {
    const text = await res.text()
    const classified = parseMetaError(text, res.status)
    return { success: false, error: classified.message, errorType: classified.type, retryable: classified.retryable }
  }
  return { success: true }
}

async function uploadFacebookPhoto(
  pageId: string,
  pageAccessToken: string,
  url: string,
  caption?: string,
): Promise<{ id: string }> {
  const body: Record<string, unknown> = { url, access_token: pageAccessToken }
  if (caption) body.caption = caption

  const res = await fetchWithTimeout(`${GRAPH_URL}/${pageId}/photos`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })

  const handled = await handleMetaResponse(res, 'Facebook photo upload')
  if (!handled.success) throw new Error(handled.error || 'Facebook photo upload failed')

  const data: { id: string } = await res.json()
  return data
}

export async function publishToFacebook(
  pageId: string,
  pageAccessToken: string,
  message: string,
  mediaUrls?: string[],
): Promise<PublishResult> {
  try {
    const images = (mediaUrls || []).filter(Boolean)

    if (images.length === 0) {
      const res = await fetchWithTimeout(`${GRAPH_URL}/${pageId}/feed`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, access_token: pageAccessToken }),
      })

      const handled = await handleMetaResponse(res, 'Facebook post')
      if (!handled.success) return handled

      const data: FacebookPostResponse = await res.json()
      return { success: true, postId: data.id, postUrl: getFacebookPostUrl(pageId, data.id) }
    }

    if (images.length === 1) {
      const photo = await uploadFacebookPhoto(pageId, pageAccessToken, images[0], message)
      return { success: true, postId: photo.id, postUrl: getFacebookPostUrl(pageId, photo.id) }
    }

    const uploaded: { id: string }[] = []
    for (const url of images) {
      uploaded.push(await uploadFacebookPhoto(pageId, pageAccessToken, url))
    }

    const res = await fetchWithTimeout(`${GRAPH_URL}/${pageId}/feed`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message,
        attached_media: uploaded.map((p) => ({ media_fbid: p.id })),
        access_token: pageAccessToken,
      }),
    })

    const handled = await handleMetaResponse(res, 'Facebook post')
    if (!handled.success) return handled

    const data: FacebookPostResponse = await res.json()
    return { success: true, postId: data.id, postUrl: getFacebookPostUrl(pageId, data.id) }
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return { success: false, error: 'Request to Meta timed out. Post will retry automatically.', errorType: 'network_error', retryable: true }
    }
    const message = err instanceof Error ? err.message : 'Unknown Facebook publish error'
    return { success: false, error: message, errorType: 'network_error', retryable: true }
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
      return { success: false, error: 'Instagram requires media (image or video) to publish', errorType: 'media_error', retryable: false }
    }

    const body: Record<string, unknown> = {
      image_url: mediaUrl,
      caption,
      access_token: pageAccessToken,
    }
    if (mediaType) body.media_type = mediaType

    const containerRes = await fetchWithTimeout(`${GRAPH_URL}/${instagramAccountId}/media`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })

    const handled = await handleMetaResponse(containerRes, 'Instagram container creation')
    if (!handled.success) return handled

    const container: InstagramMediaResponse = await containerRes.json()

    const publishRes = await fetchWithTimeout(`${GRAPH_URL}/${instagramAccountId}/media_publish`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ creation_id: container.id, access_token: pageAccessToken }),
    })

    const publishHandled = await handleMetaResponse(publishRes, 'Instagram publish')
    if (!publishHandled.success) return publishHandled

    const result: InstagramMediaResponse = await publishRes.json()
    return { success: true, postId: result.id, postUrl: `https://instagram.com/p/${result.id}/` }
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return { success: false, error: 'Request to Meta timed out. Post will retry automatically.', errorType: 'network_error', retryable: true }
    }
    const message = err instanceof Error ? err.message : 'Unknown Instagram publish error'
    return { success: false, error: message, errorType: 'network_error', retryable: true }
  }
}

export async function getPostStatus(postId: string, accessToken: string): Promise<{ status: string; error?: string }> {
  try {
    const res = await fetchWithTimeout(`${GRAPH_URL}/${postId}?fields=status,error&access_token=${accessToken}`)

    if (!res.ok) {
      const text = await res.text()
      const classified = parseMetaError(text, res.status)
      return { status: 'unknown', error: classified.message }
    }

    const data = await res.json()
    return { status: data.status || 'published', error: data.error?.message }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    return { status: 'unknown', error: message }
  }
}

export function getFacebookPostUrl(pageId: string, postId: string): string {
  return `https://facebook.com/${pageId}/posts/${postId}`
}
