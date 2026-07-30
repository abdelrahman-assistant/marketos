export interface AuditLog {
  id: string
  admin_id: string
  action: string
  target_type: string
  target_id: string | null
  metadata: Record<string, unknown>
  created_at: string
}

export interface AuditLogListParams {
  search?: string
  action?: string
  admin_id?: string
  target_type?: string
  date_from?: string
  date_to?: string
  sort?: string
  order?: string
  page?: number
  pageSize?: number
}

export type AuditAction =
  | 'create_plan'
  | 'update_plan'
  | 'archive_plan'
  | 'restore_plan'
  | 'create_workspace'
  | 'update_workspace'
  | 'suspend_workspace'
  | 'restore_workspace'
  | 'archive_workspace'
  | 'restore_archived_workspace'
  | 'update_user'
  | 'suspend_user'
  | 'unsuspend_user'
  | 'change_user_plan'
  | 'admin_change_plan'
  | 'admin_cancel_subscription'
  | 'admin_reactivate_subscription'
  | 'update_content'
  | 'delete_content'
  | 'restore_content'
  | 'bulk_delete_content'
  | 'bulk_restore_content'
