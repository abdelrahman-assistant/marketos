import type { MetaErrorResponse } from './types'

export interface ClassifiedError {
  type: 'token_expired' | 'rate_limited' | 'permission_error' | 'content_too_long' | 'duplicate' | 'media_error' | 'network_error' | 'platform_unavailable' | 'unknown'
  message: string
  retryable: boolean
  retryAfterSeconds?: number
  code?: number
  subcode?: number
}

export function parseMetaError(body: string, status: number): ClassifiedError {
  if (status === 429) {
    return {
      type: 'rate_limited',
      message: 'Meta API rate limit reached. Try again in a few minutes.',
      retryable: true,
      retryAfterSeconds: 60,
      code: 429,
    }
  }

  if (status >= 500) {
    return {
      type: 'platform_unavailable',
      message: 'Meta platform is temporarily unavailable. Post will retry automatically.',
      retryable: true,
      code: status,
    }
  }

  let parsed: MetaErrorResponse | null = null
  try {
    parsed = JSON.parse(body) as MetaErrorResponse
  } catch {
    return networkError(body, status)
  }

  if (!parsed?.error) {
    return networkError(body, status)
  }

  const { code, error_subcode, message } = parsed.error

  if (code === 190) {
    if (error_subcode === 463 || error_subcode === 468) {
      return {
        type: 'token_expired',
        message: 'Your Facebook connection expired. Reconnect to publish.',
        retryable: false,
        code,
        subcode: error_subcode,
      }
    }
    return {
      type: 'token_expired',
      message: 'Your Facebook access token is invalid. Reconnect your account.',
      retryable: false,
      code,
      subcode: error_subcode,
    }
  }

  if (code === 4 || code === 17 || code === 32) {
    return {
      type: 'rate_limited',
      message: 'Meta API rate limit reached. Try again in a few minutes.',
      retryable: true,
      code,
      subcode: error_subcode,
    }
  }

  if (code === 10 || code === 200) {
    return {
      type: 'permission_error',
      message: `PortfolioHub needs additional permissions. Reconnect your account.`,
      retryable: false,
      code,
      subcode: error_subcode,
    }
  }

  if (code === 100 && error_subcode === 1487203) {
    return {
      type: 'content_too_long',
      message: 'Content exceeds the platform character limit.',
      retryable: false,
      code,
      subcode: error_subcode,
    }
  }

  if (code === 506) {
    return {
      type: 'duplicate',
      message: 'This post appears to be a duplicate of an existing post.',
      retryable: false,
      code,
      subcode: error_subcode,
    }
  }

  if (code === 100 && (message?.toLowerCase().includes('media') || message?.toLowerCase().includes('image') || message?.toLowerCase().includes('video'))) {
    return {
      type: 'media_error',
      message: 'Media could not be attached to post. Check that the file is valid and accessible.',
      retryable: true,
      code,
      subcode: error_subcode,
    }
  }

  return {
    type: 'unknown',
    message: message || `Meta API error (${status})`,
    retryable: false,
    code,
    subcode: error_subcode,
  }
}

export function fetchWithTimeout(url: string, options: RequestInit & { timeout?: number } = {}): Promise<Response> {
  const { timeout = 30000, ...fetchOptions } = options
  const controller = new AbortController()
  const id = setTimeout(() => controller.abort(), timeout)
  return fetch(url, { ...fetchOptions, signal: controller.signal }).finally(() => clearTimeout(id))
}

function networkError(body: string, status: number): ClassifiedError {
  if (body.includes('Failed to fetch') || body.includes('ECONNREFUSED') || body.includes('ENOTFOUND') || body.includes('ETIMEDOUT')) {
    return {
      type: 'network_error',
      message: 'Could not reach Meta. Post will retry automatically.',
      retryable: true,
    }
  }
  return {
    type: 'unknown',
    message: `Meta API error (${status}): ${body.slice(0, 200)}`,
    retryable: false,
  }
}

const PLATFORM_LIMITS: Record<string, { caption: number; title?: number }> = {
  facebook: { caption: 63206 },
  instagram: { caption: 2200 },
  linkedin: { caption: 3000 },
  x: { caption: 280 },
  threads: { caption: 500 },
  tiktok: { caption: 2200 },
}

export function validateContentLength(platform: string, caption: string, title?: string): string | null {
  const limits = PLATFORM_LIMITS[platform]
  if (!limits) return null
  if (caption.length > limits.caption) {
    return `Content exceeds the ${platform} character limit of ${limits.caption.toLocaleString()} characters (currently ${caption.length}).`
  }
  if (limits.title && title && title.length > limits.title) {
    return `Title exceeds the ${platform} limit of ${limits.title.toLocaleString()} characters.`
  }
  return null
}
