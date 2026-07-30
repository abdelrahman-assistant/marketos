export type SupportTicketStatus = 'open' | 'pending' | 'resolved' | 'closed'
export type SupportTicketPriority = 'low' | 'medium' | 'high' | 'critical'

export interface SupportTicket {
  id: string
  user_id: string
  user_email: string | null
  workspace_id: string | null
  workspace_name: string | null
  subject: string
  status: SupportTicketStatus
  priority: SupportTicketPriority
  assigned_to: string | null
  assigned_email: string | null
  created_at: string
  updated_at: string
  resolved_at: string | null
  resolved_by: string | null
  total_count: number
}

export interface SupportTicketListParams {
  search?: string
  status?: string
  priority?: string
  assigned_to?: string
  date_from?: string
  date_to?: string
  sort?: string
  order?: string
  page?: number
  pageSize?: number
}

export interface SupportTicketUpdateData {
  status?: SupportTicketStatus
  priority?: SupportTicketPriority
  assigned_to?: string | null
}

export interface SupportTicketCreateData {
  user_id: string
  workspace_id?: string | null
  subject: string
  message?: string
}

export interface SupportMessage {
  id: string
  ticket_id: string
  sender_id: string
  sender_email: string | null
  message: string
  created_at: string
  attachments: Record<string, unknown>[]
}
