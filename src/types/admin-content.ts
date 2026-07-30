export interface ContentAdminRow {
  id: string
  title: string | null
  caption: string | null
  workspace_id: string
  workspace_name: string | null
  platform: string | null
  status: string
  scheduled_at: string | null
  published_at: string | null
  created_at: string
  updated_at: string
  deleted_at: string | null
  total_count: number
}

export interface ContentAdminListParams {
  search?: string
  workspace_id?: string
  status?: string
  platform?: string
  date_from?: string
  date_to?: string
  deleted?: string
  sort?: string
  order?: string
  page?: number
  pageSize?: number
}

export interface ContentUpdateData {
  title?: string
  caption?: string
  platform?: string
  status?: string
  scheduled_at?: string | null
}
