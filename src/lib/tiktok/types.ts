export interface TikTokTokenResponse {
  access_token: string
  expires_in: number
  refresh_token?: string
  refresh_expires_in?: number
  open_id: string
  scope: string
  token_type: string
}

export interface TikTokUserProfile {
  open_id: string
  union_id?: string
  avatar_url?: string
  display_name: string
  username: string
}

export interface TikTokUserInfoResponse {
  data?: {
    user?: TikTokUserProfile
  }
  error?: {
    code?: string
    message?: string
    log_id?: string
  }
}

export interface TikTokCreatorInfoResponse {
  data?: {
    creator_bio?: string
    creator_avatar_url?: string
    creator_nickname?: string
    privacy_level_options?: string[]
    max_video_post_duration_sec?: number
  }
  error?: {
    code?: string
    message?: string
    log_id?: string
  }
}

export type TikTokPublishErrorType =
  | 'token_expired'
  | 'rate_limited'
  | 'permission_error'
  | 'content_too_long'
  | 'duplicate'
  | 'media_error'
  | 'network_error'
  | 'platform_unavailable'
  | 'unknown'

export interface TikTokPublishResult {
  success: boolean
  postId?: string
  publishId?: string
  postUrl?: string | null
  status?: string
  error?: string
  errorType?: TikTokPublishErrorType
  retryable?: boolean
}
