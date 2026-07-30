export interface WebhookLog {
  id: string
  event_type: string
  direction: 'incoming' | 'outgoing'
  payload: Record<string, unknown>
  response: Record<string, unknown> | null
  status: string | null
  error_message: string | null
  created_at: string
}

export interface WebhookLogListParams {
  event_type?: string
  direction?: string
  status?: string
  date_from?: string
  date_to?: string
  sort?: string
  order?: string
  page?: number
  pageSize?: number
}
