export interface XClassifiedError {
  type: 'token_expired' | 'rate_limited' | 'permission_error' | 'content_too_long' | 'duplicate' | 'media_error' | 'network_error' | 'platform_unavailable' | 'unknown'
  message: string
  retryable: boolean
  retryAfterSeconds?: number
  code?: number
}

interface XApiErrorBody {
  title?: string
  detail?: string
  type?: string
  status?: number
  errors?: { code?: number; message?: string; parameters?: Record<string, unknown> }[]
}

export function parseXError(body: string, status: number): XClassifiedError {
  if (status === 429) {
    return {
      type: 'rate_limited',
      message: 'X API rate limit reached. Try again in a few minutes.',
      retryable: true,
      retryAfterSeconds: 60,
      code: 429,
    }
  }

  if (status === 401) {
    return {
      type: 'token_expired',
      message: 'Your X connection expired. Reconnect to publish.',
      retryable: false,
      code: 401,
    }
  }

  if (status === 403) {
    return {
      type: 'permission_error',
      message: 'PortfolioHub lacks permission to post to this X account. Reconnect your account.',
      retryable: false,
      code: 403,
    }
  }

  if (status >= 500) {
    return {
      type: 'platform_unavailable',
      message: 'X platform is temporarily unavailable. Post will retry automatically.',
      retryable: true,
      code: status,
    }
  }

  let parsed: XApiErrorBody | null = null
  try {
    parsed = JSON.parse(body) as XApiErrorBody
  } catch {
    return networkError(body, status)
  }

  const detail = (parsed.detail || parsed.errors?.[0]?.message || parsed.title || '').toLowerCase()

  if (detail.includes('duplicate') || detail.includes('already posted') || detail.includes('unique')) {
    return {
      type: 'duplicate',
      message: 'This post appears to be a duplicate of an existing post.',
      retryable: false,
      code: parsed.status,
    }
  }

  if (detail.includes('length') || detail.includes('280') || detail.includes('too long') || detail.includes('character')) {
    return {
      type: 'content_too_long',
      message: 'Content exceeds the X character limit of 280 characters.',
      retryable: false,
      code: parsed?.status,
    }
  }

  if (detail.includes('media') || detail.includes('image') || detail.includes('video')) {
    return {
      type: 'media_error',
      message: 'Media could not be attached to post. Check that the file is valid and accessible.',
      retryable: true,
      code: parsed?.status,
    }
  }

  if (detail.includes('not authorized') || detail.includes('forbidden')) {
    return {
      type: 'permission_error',
      message: 'X access was revoked. Reconnect your account and try again.',
      retryable: false,
      code: parsed?.status,
    }
  }

  return {
    type: 'unknown',
    message: parsed.detail || parsed.title || `X API error (${status})`,
    retryable: false,
    code: parsed?.status,
  }
}

export function xFetchWithTimeout(url: string, options: RequestInit & { timeout?: number } = {}): Promise<Response> {
  const { timeout = 30000, ...fetchOptions } = options
  const controller = new AbortController()
  const id = setTimeout(() => controller.abort(), timeout)
  return fetch(url, { ...fetchOptions, signal: controller.signal }).finally(() => clearTimeout(id))
}

function networkError(body: string, status: number): XClassifiedError {
  if (body.includes('Failed to fetch') || body.includes('ECONNREFUSED') || body.includes('ENOTFOUND') || body.includes('ETIMEDOUT')) {
    return {
      type: 'network_error',
      message: 'Could not reach X. Post will retry automatically.',
      retryable: true,
    }
  }
  return {
    type: 'unknown',
    message: `X API error (${status}): ${body.slice(0, 200)}`,
    retryable: false,
  }
}