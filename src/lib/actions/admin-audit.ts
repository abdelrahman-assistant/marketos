'use server'

import { revalidatePath } from 'next/cache'
import { requirePlatformAdmin } from './admin-workspaces'
import type { AuditLog, AuditLogListParams } from '@/types/audit'

export async function getAuditLogsList(
  params: AuditLogListParams = {},
): Promise<{ data: AuditLog[]; total: number }> {
  const { supabase } = await requirePlatformAdmin()

  const page = params.page || 1
  const pageSize = params.pageSize || 20
  const offset = (page - 1) * pageSize

  let query = supabase
    .from('admin_audit_logs')
    .select('*', { count: 'exact' })

  if (params.search) {
    query = query.or(
      `action.ilike.%${params.search}%,target_type.ilike.%${params.search}%`,
    )
  }

  if (params.action && params.action !== 'all') {
    query = query.eq('action', params.action)
  }

  if (params.admin_id) {
    query = query.eq('admin_id', params.admin_id)
  }

  if (params.target_type) {
    query = query.eq('target_type', params.target_type)
  }

  if (params.date_from) {
    query = query.gte('created_at', params.date_from)
  }

  if (params.date_to) {
    query = query.lte('created_at', params.date_to)
  }

  const sort = params.sort || 'created_at'
  const order = params.order || 'desc'
  query = query.order(sort, { ascending: order === 'asc' })
  query = query.range(offset, offset + pageSize - 1)

  const { data, error, count } = await query

  if (error) throw new Error(error.message)

  return { data: (data || []) as AuditLog[], total: count || 0 }
}

export async function getAuditLogDetail(id: string): Promise<AuditLog | null> {
  const { supabase } = await requirePlatformAdmin()

  const { data, error } = await supabase
    .from('admin_audit_logs')
    .select('*')
    .eq('id', id)
    .single()

  if (error) throw new Error(error.message)

  return data as AuditLog | null
}

export async function exportAuditLogs(params: AuditLogListParams = {}): Promise<string> {
  const { supabase } = await requirePlatformAdmin()

  let query = supabase
    .from('admin_audit_logs')
    .select('*')
    .order('created_at', { ascending: false })

  if (params.search) {
    query = query.or(
      `action.ilike.%${params.search}%,target_type.ilike.%${params.search}%`,
    )
  }

  if (params.action && params.action !== 'all') {
    query = query.eq('action', params.action)
  }

  if (params.admin_id) {
    query = query.eq('admin_id', params.admin_id)
  }

  if (params.target_type) {
    query = query.eq('target_type', params.target_type)
  }

  if (params.date_from) {
    query = query.gte('created_at', params.date_from)
  }

  if (params.date_to) {
    query = query.lte('created_at', params.date_to)
  }

  const { data, error } = await query

  if (error) throw new Error(error.message)

  const logs = (data || []) as AuditLog[]
  const header = 'Action,Target Type,Target ID,Admin ID,Date,Metadata'
  const rows = logs.map((l) => {
    const meta = JSON.stringify(l.metadata || {}).replace(/"/g, '""')
    return `${l.action},${l.target_type},${l.target_id || ''},${l.admin_id},${l.created_at},"${meta}"`
  })

  return [header, ...rows].join('\n')
}

async function revalidateAuditLogs() {
  revalidatePath('/owner/audit-logs')
}

export { revalidateAuditLogs as revalidateAudit }
