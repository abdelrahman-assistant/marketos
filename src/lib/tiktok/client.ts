import { tiktokFetchWithTimeout, parseTikTokError } from './errors'
import type { TikTokCreatorInfoResponse, TikTokPublishResult, TikTokUserInfoResponse, TikTokUserProfile } from './types'

const API_URL = 'https://open.tiktokapis.com'

const MAX_VIDEO_SIZE = 128 * 1024 * 1024
const CHUNK_SIZE = 10 * 1024 * 1024
const STATUS_POLL_INTERVAL_MS = 10_000
const MAX_STATUS_POLLS = 6

async function tiktokRequest(url: string, accessToken: string, options: RequestInit = {}): Promise<Response> {
  return tiktokFetchWithTimeout(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json; charset=UTF-8',
      ...(options.headers || {}),
    },
  })
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export async function getUserProfile(accessToken: string): Promise<TikTokUserProfile | null> {
  const res = await tiktokRequest(
    `${API_URL}/v2/user/info/?fields=open_id,union_id,avatar_url,display_name,username`,
    accessToken,
  )

  if (!res.ok) return null

  const data: TikTokUserInfoResponse = await res.json()
  if (data.error && data.error.code && data.error.code !== 'ok') return null

  return data.data?.user ?? null
}

export async function getCreatorInfo(accessToken: string): Promise<TikTokCreatorInfoResponse['data'] | null> {
  const res = await tiktokRequest(`${API_URL}/v2/post/publish/creator_info/query/`, accessToken, {
    method: 'POST',
    body: JSON.stringify({}),
  })

  if (!res.ok) return null

  const data: TikTokCreatorInfoResponse = await res.json()
  if (data.error && data.error.code && data.error.code !== 'ok') return null

  return data.data ?? null
}

async function pickPrivacyLevel(accessToken: string): Promise<string> {
  const creatorInfo = await getCreatorInfo(accessToken)
  const options = creatorInfo?.privacy_level_options
  if (options && options.length > 0) {
    return options.includes('PUBLIC_TO_EVERYONE') ? 'PUBLIC_TO_EVERYONE' : options[0]
  }
  return 'PUBLIC_TO_EVERYONE'
}

async function getVideoSize(videoUrl: string): Promise<number | null> {
  try {
    const res = await fetch(videoUrl, { method: 'HEAD' })
    const len = Number(res.headers.get('content-length'))
    if (Number.isFinite(len) && len > 0) return len
  } catch {
    // fall through to ranged GET
  }

  try {
    const res = await fetch(videoUrl, {
      method: 'GET',
      headers: { Range: 'bytes=0-0' },
    })
    const len = Number(res.headers.get('content-length'))
    if (Number.isFinite(len) && len > 0) return len
  } catch {
    // fall through
  }

  return null
}

function concatBytes(a: Uint8Array, b: Uint8Array): Uint8Array {
  const out = new Uint8Array(a.length + b.length)
  out.set(a, 0)
  out.set(b, a.length)
  return out
}

async function uploadVideoChunks(
  videoUrl: string,
  uploadUrl: string,
  videoSize: number,
  chunkSize: number,
): Promise<void> {
  const res = await fetch(videoUrl)
  if (!res.ok || !res.body) {
    throw new Error(`Failed to download the video from your media library (${res.status})`)
  }

  const reader = res.body.getReader()
  let buffer: Uint8Array = new Uint8Array(0)
  let uploaded = 0

  const sendChunk = async (data: Uint8Array) => {
    const start = uploaded
    const end = start + data.length - 1
    const put = await tiktokFetchWithTimeout(uploadUrl, {
      method: 'PUT',
      headers: {
        'Content-Range': `bytes ${start}-${end}/${videoSize}`,
        'Content-Type': 'video/mp4',
        'Content-Length': String(data.length),
      },
      body: data as unknown as BodyInit,
      timeout: 120000,
    })
    if (!put.ok && put.status !== 201 && put.status !== 206) {
      const text = await put.text().catch(() => '')
      throw new Error(`TikTok chunk upload failed (${put.status}): ${text.slice(0, 200)}`)
    }
    uploaded += data.length
  }

  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    buffer = concatBytes(buffer, value)

    while (buffer.length >= chunkSize) {
      const chunk = buffer.slice(0, chunkSize)
      buffer = buffer.slice(chunkSize)
      await sendChunk(chunk)
    }
  }

  if (buffer.length > 0) await sendChunk(buffer)
  if (uploaded !== videoSize) {
    throw new Error(`Uploaded ${uploaded} of ${videoSize} bytes to TikTok`)
  }
}

export async function publishVideoToTikTok(
  accessToken: string,
  videoUrl: string,
  caption: string,
): Promise<TikTokPublishResult> {
  try {
    const videoSize = await getVideoSize(videoUrl)
    if (!videoSize) {
      return {
        success: false,
        error: 'Could not determine the video file size. Make sure the video is stored in your media library.',
        errorType: 'media_error',
        retryable: false,
      }
    }
    if (videoSize > MAX_VIDEO_SIZE) {
      return {
        success: false,
        error: `TikTok videos are limited to 128MB. This video is ${(videoSize / 1024 / 1024).toFixed(1)}MB.`,
        errorType: 'media_error',
        retryable: false,
      }
    }

    const chunkSize = Math.min(CHUNK_SIZE, videoSize)
    const totalChunkCount = Math.ceil(videoSize / chunkSize)
    const privacyLevel = await pickPrivacyLevel(accessToken)

    const initRes = await tiktokRequest(`${API_URL}/v2/post/publish/video/init/`, accessToken, {
      method: 'POST',
      body: JSON.stringify({
        post_info: {
          title: caption.slice(0, 2200),
          privacy_level: privacyLevel,
          disable_duet: false,
          disable_comment: false,
          disable_stitch: false,
        },
        source_info: {
          source: 'FILE_UPLOAD',
          video_size: videoSize,
          chunk_size: chunkSize,
          total_chunk_count: totalChunkCount,
        },
      }),
    })

    if (!initRes.ok) {
      const initText = await initRes.text().catch(() => '')
      const classified = parseTikTokError(initText, initRes.status)
      return { success: false, error: classified.message, errorType: classified.type, retryable: classified.retryable }
    }

    const initData = await initRes.json()
    const publishId: string | undefined = initData?.data?.publish_id
    const uploadUrl: string | undefined = initData?.data?.upload_url

    if (!publishId || !uploadUrl) {
      return {
        success: false,
        error: 'TikTok did not return an upload URL. This may be because your app has not been approved by TikTok yet.',
        errorType: 'permission_error',
        retryable: false,
      }
    }

    await uploadVideoChunks(videoUrl, uploadUrl, videoSize, chunkSize)

    for (let i = 0; i < MAX_STATUS_POLLS; i++) {
      await sleep(STATUS_POLL_INTERVAL_MS)

      const statusRes = await tiktokRequest(`${API_URL}/v2/post/publish/status/fetch/`, accessToken, {
        method: 'POST',
        body: JSON.stringify({ publish_id: publishId }),
      })

      if (!statusRes.ok) {
        const statusText = await statusRes.text().catch(() => '')
        const classified = parseTikTokError(statusText, statusRes.status)
        if (i < MAX_STATUS_POLLS - 1 && classified.retryable) continue
        return { success: false, error: classified.message, errorType: classified.type, retryable: classified.retryable }
      }

      const statusData = await statusRes.json()
      const status: string | undefined = statusData?.data?.status

      if (status === 'PUBLISH_COMPLETE') {
        const postId = statusData?.data?.post_id || statusData?.data?.publicaly_available_post_id?.[0] || undefined
        return { success: true, publishId, postId, status }
      }

      if (status === 'FAILED') {
        const reason = statusData?.data?.fail_reason || 'unknown reason'
        return {
          success: false,
          error: `TikTok could not publish the video: ${reason}`,
          errorType: 'media_error',
          retryable: true,
          status,
        }
      }

      if (status === 'SEND_TO_USER_INBOX') {
        return { success: true, publishId, status }
      }
    }

    return { success: true, publishId, status: 'PROCESSING' }
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return {
        success: false,
        error: 'Request to TikTok timed out. Post will retry automatically.',
        errorType: 'network_error',
        retryable: true,
      }
    }
    const message = err instanceof Error ? err.message : 'Unknown TikTok publish error'
    return { success: false, error: message, errorType: 'network_error', retryable: true }
  }
}

export function getTikTokPostUrl(accountName: string, postId: string | undefined): string | null {
  if (!postId) return null
  const match = accountName.match(/@([A-Za-z0-9_.]+)/)
  if (!match) return null
  return `https://www.tiktok.com/@${match[1]}/video/${postId}`
}