import type { FacebookPostResponse, InstagramMediaResponse, PublishResult } from './types'
import { fetchWithTimeout, parseMetaError } from './errors'
import { getRateLimitDelay, trackPlatformCall, retryWithBackoff, sleep } from '@/lib/rate-limit'

const API_VERSION = process.env.META_API_VERSION || 'v22.0'
const GRAPH_URL = `https://graph.facebook.com/${API_VERSION}`
const VIDEO_EXT_REGEX = /\.(mp4|webm|mov|m4v|avi|mkv)(\?|$)/i

async function graphRequest(
  platform: 'facebook' | 'instagram',
  url: string,
  options: RequestInit & { timeout?: number } = {},
): Promise<Response> {
  const delay = getRateLimitDelay(platform)
  if (delay > 0) await sleep(delay)

  return retryWithBackoff(
    async () => {
      const res = await fetchWithTimeout(url, options)

      if (res.status === 429 || res.status >= 500) {
        trackPlatformCall(platform)
        const text = await res.text().catch(() => '')
        const classified = parseMetaError(text, res.status)
        if (classified.retryable && (classified.type === 'rate_limited' || classified.type === 'platform_unavailable')) {
          const err = new Error(classified.message) as Error & { retryable?: boolean }
          err.retryable = true
          throw err
        }
        return res
      }

      trackPlatformCall(platform)
      return res
    },
    {
      maxRetries: 2,
      baseDelayMs: 2000,
      maxDelayMs: 15000,
      isRetryable: (err) => (err as { retryable?: boolean }).retryable === true,
    },
  )
}

async function handleMetaResponse(res: Response): Promise<PublishResult> {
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
  published = true,
): Promise<{ id: string }> {
  const body: Record<string, unknown> = { url, access_token: pageAccessToken, published }
  if (caption) body.caption = caption

  const res = await graphRequest('facebook', `${GRAPH_URL}/${pageId}/photos`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })

  const handled = await handleMetaResponse(res)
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
      const res = await graphRequest('facebook', `${GRAPH_URL}/${pageId}/feed`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, access_token: pageAccessToken }),
      })

      const handled = await handleMetaResponse(res)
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
      uploaded.push(await uploadFacebookPhoto(pageId, pageAccessToken, url, undefined, false))
    }

    const res = await graphRequest('facebook', `${GRAPH_URL}/${pageId}/feed`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message,
        attached_media: uploaded.map((p) => ({ media_fbid: p.id })),
        access_token: pageAccessToken,
      }),
    })

    const handled = await handleMetaResponse(res)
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

    const isVideo = mediaType === 'VIDEO' || mediaType === 'REELS' || (!mediaType && VIDEO_EXT_REGEX.test(mediaUrl))
    const effectiveType = mediaType === 'REELS' ? 'REELS' : isVideo ? 'VIDEO' : 'IMAGE'

    const body: Record<string, unknown> = {
      caption,
      access_token: pageAccessToken,
    }
    if (isVideo) {
      body.video_url = mediaUrl
      body.media_type = effectiveType
    } else {
      body.image_url = mediaUrl
      if (mediaType) body.media_type = mediaType
    }

    const containerRes = await graphRequest('instagram', `${GRAPH_URL}/${instagramAccountId}/media`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })

    const handled = await handleMetaResponse(containerRes)
    if (!handled.success) return handled

    const container: InstagramMediaResponse = await containerRes.json()

    const publishRes = await graphRequest('instagram', `${GRAPH_URL}/${instagramAccountId}/media_publish`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ creation_id: container.id, access_token: pageAccessToken }),
    })

    const publishHandled = await handleMetaResponse(publishRes)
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
