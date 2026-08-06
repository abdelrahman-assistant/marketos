export interface MetaTokenResponse {
  access_token: string
  token_type?: string
  expires_in?: number
  refresh_token?: string
}

export interface MetaPage {
  id: string
  name: string
  access_token: string
  category?: string
  tasks?: string[]
}

export interface MetaPagesResponse {
  data: MetaPage[]
  paging?: { cursors: { before: string; after: string }; next?: string }
}

export interface InstagramAccount {
  id: string
  username: string
  name?: string
  profile_picture_url?: string
}

export interface InstagramMediaResponse {
  id: string
  permalink?: string
}

export interface FacebookPostResponse {
  id: string
  permalink_url?: string
  created_time?: string
}

export interface MetaError {
  message: string
  type: string
  code: number
  error_subcode?: number
  fbtrace_id?: string
}

export interface MetaErrorResponse {
  error: MetaError
}

export interface PublishResult {
  success: boolean
  postId?: string
  postUrl?: string
  error?: string
  errorType?: 'token_expired' | 'rate_limited' | 'permission_error' | 'content_too_long' | 'duplicate' | 'media_error' | 'network_error' | 'platform_unavailable' | 'unknown'
  retryable?: boolean
}

export interface AccountInfo {
  id: string
  name: string
  platform: 'facebook' | 'instagram'
  accessToken: string
  picture?: string
  instagramBusinessAccount?: InstagramAccount
}
