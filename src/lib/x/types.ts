export interface XTokenResponse {
  token_type: string
  expires_in: number
  access_token: string
  scope: string
  refresh_token?: string
}

export interface XUser {
  id: string
  name: string
  username: string
  profile_image_url?: string
}

export interface XUsersMeResponse {
  data?: XUser
  errors?: { title?: string; detail?: string; parameter?: string }[]
}

export interface XTweetCreateResponse {
  data?: { id: string; text: string }
  errors?: { title?: string; detail?: string; type?: string; parameters?: Record<string, unknown> }[]
}

export interface XPublishResult {
  success: boolean
  tweetId?: string
  tweetUrl?: string
  error?: string
  errorType?: 'token_expired' | 'rate_limited' | 'permission_error' | 'content_too_long' | 'duplicate' | 'media_error' | 'network_error' | 'platform_unavailable' | 'unknown'
  retryable?: boolean
}
