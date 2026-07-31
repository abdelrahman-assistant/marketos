import type { SupabaseClient } from '@supabase/supabase-js'
import type { AuditAction } from '@/types/audit'

export class AuditService {
  static async log(
    supabase: SupabaseClient,
    action: AuditAction | string,
    targetType: string,
    targetId: string | null,
    metadata?: Record<string, unknown>,
    adminId?: string,
  ) {
    let resolvedAdminId = adminId
    if (!resolvedAdminId) {
      const { data: { user } } = await supabase.auth.getUser()
      if (user) resolvedAdminId = user.id
    }

    if (!resolvedAdminId) {
      console.warn('AuditService.log: no admin_id available, skipping')
      return null
    }

    const { data, error } = await supabase
      .from('admin_audit_logs')
      .insert({
        admin_id: resolvedAdminId,
        action,
        target_type: targetType,
        target_id: targetId,
        metadata: metadata || {},
      })
      .select()
      .single()

    if (error) {
      console.error('AuditService.log error:', error)
      return null
    }

    return data
  }

  static async logError(
    supabase: SupabaseClient,
    action: AuditAction | string,
    targetType: string,
    targetId: string | null,
    error: unknown,
    metadata?: Record<string, unknown>,
    adminId?: string,
  ) {
    const message = error instanceof Error ? error.message : String(error)
    console.error(`[audit] ${action} failed:`, error)
    await this.log(supabase, `error.${action}`, targetType, targetId, {
      ...metadata,
      error: message.slice(0, 1000),
    }, adminId)
  }
}
