export type PublishingStatus = 'queued' | 'publishing' | 'published' | 'failed' | 'canceled'
export type PublishingPlatform = 'facebook' | 'instagram' | 'twitter' | 'linkedin' | 'tiktok' | 'x' | 'threads'

export interface PublishingQueueItem {
  id: string
  content_id: string
  content_title: string
  content_caption: string | null
  workspace_id: string
  workspace_name: string | null
  user_email: string | null
  platform: string
  status: PublishingStatus
  connected_account_name: string | null
  scheduled_at: string | null
  attempts: number
  error_message: string | null
  created_at: string
}

export interface PublishingQueueListParams {
  search?: string
  status?: string
  platform?: string
  workspace_id?: string
  date_from?: string
  date_to?: string
  sort?: string
  order?: string
  page?: number
  pageSize?: number
}

export interface PublishingHistoryItem {
  id: string
  content_id: string
  content_title: string
  workspace_id: string
  workspace_name: string | null
  user_email: string | null
  platform: string
  status: PublishingStatus
  connected_account_name: string | null
  platform_post_url: string | null
  platform_post_id: string | null
  error_message: string | null
  attempted_at: string
  published_at: string | null
  time_taken_seconds: number | null
}

export interface PublishingHistoryListParams {
  search?: string
  status?: string
  platform?: string
  workspace_id?: string
  user_id?: string
  date_from?: string
  date_to?: string
  sort?: string
  order?: string
  page?: number
  pageSize?: number
}
