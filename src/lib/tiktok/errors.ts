export interface TikTokClassifiedError {
  type: 'token_expired' | 'rate_limited' | 'permission_error' | 'content_too_long' | 'duplicate' | 'media_error' | 'network_error' | 'platform_unavailable' | 'unknown'
  message: string
  retryable: boolean
  retryAfterSeconds?: number
  code?: number
  logId?: string
}

interface TikTokErrorBody {
  error?: {
    code?: number
    message?: string
    log_id?: string
  }
}

const TOKEN_ERROR_CODES = [40100, 40101, 40102, 40103, 40104, 40105]
const RATE_LIMIT_CODES = [40008, 40004]
const PERMISSION_CODES = [40106, 40002, 43002, 43003]

export const TIKTOK_CAPTION_LIMIT = 2200
export const TIKTOK_VIDEO_MAX_SIZE_BYTES = 128 * 1024 * 1024
export const TIKTOK_VIDEO_ALLOWED_EXTENSIONS = ['mp4', 'webm', 'mov', 'm4v']

export function validateTikTokVideoUrl(url: string): string | null {
  const cleanUrl = url.split('?')[0].toLowerCase()
  const ext = cleanUrl.split('.').pop() || ''
  if (!TIKTOK_VIDEO_ALLOWED_EXTENSIONS.includes(ext)) {
    return 'TikTok requires a video file (MP4, WebM, MOV, or M4V). Images and audio-only files are not supported.'
  }
  return null
}

export function validateTikTokCaption(caption: string): string | null {
  if (caption.length > TIKTOK_CAPTION_LIMIT) {
    return `TikTok captions are limited to ${TIKTOK_CAPTION_LIMIT} characters (currently ${caption.length}).`
  }
  return null
}

export function parseTikTokError(body: string, status: number): TikTokClassifiedError {
  if (status === 429) {
    return {
      type: 'rate_limited',
      message: 'TikTok API rate limit reached. Try again in a few minutes.',
      retryable: true,
      retryAfterSeconds: 60,
      code: 429,
    }
  }

  if (status >= 500) {
    return {
      type: 'platform_unavailable',
      message: 'TikTok platform is temporarily unavailable. Post will retry automatically.',
      retryable: true,
      code: status,
    }
  }

  let parsed: TikTokErrorBody | null = null
  try {
    parsed = JSON.parse(body) as TikTokErrorBody
  } catch {
    return networkError(body, status)
  }

  const meta = parsed?.error
  const code = meta?.code
  const message = (meta?.message || '').toLowerCase()

  if (code && TOKEN_ERROR_CODES.includes(code)) {
    return {
      type: 'token_expired',
      message: 'Your TikTok connection expired. Reconnect to publish.',
      retryable: false,
      code,
      logId: meta?.log_id,
    }
  }

  if (code && RATE_LIMIT_CODES.includes(code)) {
    return {
      type: 'rate_limited',
      message: 'TikTok API rate limit reached. Try again in a few minutes.',
      retryable: true,
      code,
      logId: meta?.log_id,
    }
  }

  if (code && PERMISSION_CODES.includes(code)) {
    return {
      type: 'permission_error',
      message: 'PortfolioHub lacks permission for this TikTok account. Verify your business account and reconnect.',
      retryable: false,
      code,
      logId: meta?.log_id,
    }
  }

  if (message.includes('duplicate') || message.includes('already')) {
    return {
      type: 'duplicate',
      message: 'This post appears to be a duplicate of an existing post.',
      retryable: false,
      code,
      logId: meta?.log_id,
    }
  }

  if (message.includes('caption') || message.includes('length') || message.includes('2200') || message.includes('too long')) {
    return {
      type: 'content_too_long',
      message: 'Content exceeds the TikTok caption limit of 2200 characters.',
      retryable: false,
      code,
      logId: meta?.log_id,
    }
  }

  if (message.includes('video') || message.includes('media') || message.includes('file')) {
    return {
      type: 'media_error',
      message: 'The video could not be processed. Check the file format, size, and duration.',
      retryable: true,
      code,
      logId: meta?.log_id,
    }
  }

  return {
    type: 'unknown',
    message: meta?.message || `TikTok API error (${status})`,
    retryable: false,
    code,
    logId: meta?.log_id,
  }
}

export function tiktokFetchWithTimeout(url: string, options: RequestInit & { timeout?: number } = {}): Promise<Response> {
  const { timeout = 30000, ...fetchOptions } = options
  const controller = new AbortController()
  const id = setTimeout(() => controller.abort(), timeout)
  return fetch(url, { ...fetchOptions, signal: controller.signal }).finally(() => clearTimeout(id))
}

function networkError(body: string, status: number): TikTokClassifiedError {
  if (body.includes('Failed to fetch') || body.includes('ECONNREFUSED') || body.includes('ENOTFOUND') || body.includes('ETIMEDOUT')) {
    return {
      type: 'network_error',
      message: 'Could not reach TikTok. Post will retry automatically.',
      retryable: true,
    }
  }
  return {
    type: 'unknown',
    message: `TikTok API error (${status}): ${body.slice(0, 200)}`,
    retryable: false,
  }
}