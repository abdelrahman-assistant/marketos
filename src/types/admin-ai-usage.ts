export interface AiUsageLog {
  id: string
  user_id: string
  workspace_id: string
  generations: number
  model: string | null
  created_at: string
  user_email?: string
  workspace_name?: string
}

export interface AiUsageStats {
  total_generations: number
  today_generations: number
  month_generations: number
  active_ai_users: number
  avg_per_user: number
  avg_per_workspace: number
  most_used_model: string | null
  most_used_model_count: number
  compliance_percentage: number
}

export interface AiUsageByDate {
  date: string
  count: number
}

export interface AiUsageListParams {
  search?: string
  workspace_id?: string
  model?: string
  date_from?: string
  date_to?: string
  sort?: string
  order?: string
  page?: number
  pageSize?: number
}

export interface TopConsumer {
  id: string
  label: string
  generations: number
  percentage: number
  rank?: number
}
