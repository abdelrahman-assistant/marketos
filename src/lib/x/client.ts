import { xFetchWithTimeout, parseXError } from './errors'
import type { XTweetCreateResponse, XUsersMeResponse, XPublishResult } from './types'

const API_URL = 'https://api.x.com'

async function xRequest(url: string, accessToken: string, options: RequestInit = {}): Promise<Response> {
  return xFetchWithTimeout(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  })
}

export async function getUserProfile(accessToken: string): Promise<{ id: string; name: string; username: string; profile_image_url?: string } | null> {
  const res = await xRequest(`${API_URL}/2/users/me?user.fields=name,username,profile_image_url,id`, accessToken)

  if (!res.ok) return null

  const data: XUsersMeResponse = await res.json()
  if (!data.data) return null

  return {
    id: data.data.id,
    name: data.data.name,
    username: data.data.username,
    profile_image_url: data.data.profile_image_url,
  }
}

export async function publishTweet(
  accessToken: string,
  text: string,
  mediaIds?: string[],
): Promise<XPublishResult> {
  try {
    const body: Record<string, unknown> = { text }
    if (mediaIds && mediaIds.length > 0) {
      body.media = { media_ids: mediaIds }
    }

    const res = await xRequest(`${API_URL}/2/tweets`, accessToken, {
      method: 'POST',
      body: JSON.stringify(body),
    })

    if (!res.ok) {
      const resText = await res.text()
      const classified = parseXError(resText, res.status)
      return { success: false, error: classified.message, errorType: classified.type, retryable: classified.retryable }
    }

    const data: XTweetCreateResponse = await res.json()
    if (!data.data) {
      const detail = data.errors?.[0]?.detail || 'X did not return a tweet id'
      return { success: false, error: detail, errorType: 'unknown', retryable: false }
    }

    return {
      success: true,
      tweetId: data.data.id,
      tweetUrl: `https://x.com/i/web/status/${data.data.id}`,
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return { success: false, error: 'Request to X timed out. Post will retry automatically.', errorType: 'network_error', retryable: true }
    }
    const message = err instanceof Error ? err.message : 'Unknown X publish error'
    return { success: false, error: message, errorType: 'network_error', retryable: true }
  }
}

export function getTweetUrl(tweetId: string): string {
  return `https://x.com/i/web/status/${tweetId}`
}
