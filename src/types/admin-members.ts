export type MemberRole = 'owner' | 'editor' | 'viewer'

export interface WorkspaceMemberAdminRow {
  id: string
  workspace_id: string
  workspace_name: string | null
  user_id: string | null
  email: string | null
  display_name: string | null
  role: MemberRole
  invited_at: string
  accepted_at: string | null
  total_count: number
}

export interface WorkspaceMemberAdminListParams {
  search?: string
  workspace_id?: string
  role?: string
  status?: string
  sort?: string
  order?: string
  page?: number
  pageSize?: number
}

export interface WorkspaceMemberUpdateData {
  role: MemberRole
}
