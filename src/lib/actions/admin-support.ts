'use server'

import { revalidatePath } from 'next/cache'
import { requirePlatformAdmin } from './admin-workspaces'
import { AuditService } from '@/lib/services/AuditService'
import type {
  SupportTicket, SupportTicketListParams, SupportTicketUpdateData,
  SupportTicketCreateData, SupportMessage, SupportTicketStatus,
} from '@/types/admin-support'

export async function getSupportTicketsList(
  params: SupportTicketListParams = {},
): Promise<{ data: SupportTicket[]; total: number }> {
  const { supabase } = await requirePlatformAdmin()

  const page = params.page || 1
  const pageSize = params.pageSize || 20
  const offset = (page - 1) * pageSize

  let query = supabase
    .from('support_tickets')
    .select(`
      id, user_id, workspace_id, subject, status, priority,
      assigned_to, created_at, updated_at, resolved_at, resolved_by,
      workspaces ( name )
    `, { count: 'exact' })

  if (params.search) {
    query = query.or(
      `subject.ilike.%${params.search}%,user_id.ilike.%${params.search}%`,
    )
  }

  if (params.status && params.status !== 'all') {
    query = query.eq('status', params.status)
  }

  if (params.priority && params.priority !== 'all') {
    query = query.eq('priority', params.priority)
  }

  if (params.assigned_to) {
    if (params.assigned_to === 'unassigned') {
      query = query.is('assigned_to', null)
    } else {
      query = query.eq('assigned_to', params.assigned_to)
    }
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

  const rows = (data || []) as any[]

  const userIds = rows.map((r: any) => r.user_id).filter(Boolean)
  const adminIds = rows.map((r: any) => r.assigned_to).filter(Boolean)

  const allUserIds = [...new Set([...userIds, ...adminIds])]

  let userEmailMap = new Map<string, string | null>()
  if (allUserIds.length > 0) {
    const { data: profiles } = await supabase
      .from('user_profiles')
      .select('user_id, display_name')
      .in('user_id', allUserIds)

    for (const p of profiles || []) {
      userEmailMap.set(p.user_id, p.display_name)
    }
  }

  const result: SupportTicket[] = rows.map((r: any) => ({
    id: r.id,
    user_id: r.user_id,
    user_email: userEmailMap.get(r.user_id) || null,
    workspace_id: r.workspace_id || null,
    workspace_name: r.workspaces?.name || null,
    subject: r.subject,
    status: r.status as SupportTicketStatus,
    priority: r.priority,
    assigned_to: r.assigned_to || null,
    assigned_email: r.assigned_to ? (userEmailMap.get(r.assigned_to) || null) : null,
    created_at: r.created_at,
    updated_at: r.updated_at,
    resolved_at: r.resolved_at || null,
    resolved_by: r.resolved_by || null,
    total_count: count || 0,
  }))

  return { data: result, total: count || 0 }
}

export async function getSupportTicketDetail(id: string) {
  const { supabase } = await requirePlatformAdmin()

  const { data: ticket, error } = await supabase
    .from('support_tickets')
    .select('*, workspaces ( name )')
    .eq('id', id)
    .single()

  if (error) throw new Error(error.message)

  const { data: messages, error: msgError } = await supabase
    .from('support_messages')
    .select('*')
    .eq('ticket_id', id)
    .order('created_at', { ascending: true })

  if (msgError) throw new Error(msgError.message)

  return { ...ticket, messages: messages || [] }
}

export async function createSupportTicket(data: SupportTicketCreateData) {
  const { supabase, user } = await requirePlatformAdmin()

  if (!data.subject || data.subject.trim().length === 0) throw new Error('Subject is required')

  const { data: ticket, error } = await supabase
    .from('support_tickets')
    .insert({
      user_id: data.user_id,
      workspace_id: data.workspace_id || null,
      subject: data.subject.trim(),
    })
    .select()
    .single()

  if (error) throw new Error(error.message)

  if (data.message && data.message.trim().length > 0) {
    const { error: msgError } = await supabase
      .from('support_messages')
      .insert({
        ticket_id: ticket.id,
        sender_id: data.user_id,
        message: data.message.trim(),
      })

    if (msgError) throw new Error(msgError.message)
  }

  AuditService.log(supabase, 'create_ticket', 'support_ticket', ticket.id, {
    subject: data.subject, user_id: data.user_id,
  }, user.id)

  revalidateOwnerSupport()
  return ticket
}

export async function createSupportMessage(ticketId: string, message: string) {
  const { supabase, user } = await requirePlatformAdmin()

  if (!message || message.trim().length === 0) throw new Error('Message is required')

  const { data: ticket } = await supabase
    .from('support_tickets')
    .select('status')
    .eq('id', ticketId)
    .single()

  if (!ticket) throw new Error('Ticket not found')
  if (ticket.status === 'closed') throw new Error('Cannot reply to a closed ticket')

  const { data: msg, error } = await supabase
    .from('support_messages')
    .insert({
      ticket_id: ticketId,
      sender_id: user.id,
      message: message.trim(),
    })
    .select()
    .single()

  if (error) throw new Error(error.message)

  const newStatus = ticket.status === 'open' ? 'pending' : ticket.status

  await supabase
    .from('support_tickets')
    .update({ updated_at: new Date().toISOString(), status: newStatus })
    .eq('id', ticketId)

  AuditService.log(supabase, 'reply_ticket', 'support_ticket', ticketId, {
    message_preview: message.trim().slice(0, 100),
  }, user.id)

  revalidateOwnerSupport()
  return msg
}

export async function updateSupportTicket(id: string, data: SupportTicketUpdateData) {
  const { supabase, user } = await requirePlatformAdmin()

  const updates: Record<string, unknown> = { updated_at: new Date().toISOString() }

  if (data.status !== undefined) {
    updates.status = data.status
    if (data.status === 'resolved' || data.status === 'closed') {
      updates.resolved_at = new Date().toISOString()
      updates.resolved_by = user.id
    }
  }

  if (data.priority !== undefined) updates.priority = data.priority
  if (data.assigned_to !== undefined) updates.assigned_to = data.assigned_to

  const { error } = await supabase
    .from('support_tickets')
    .update(updates)
    .eq('id', id)

  if (error) throw new Error(error.message)

  AuditService.log(supabase, 'update_ticket', 'support_ticket', id, { updates }, user.id)

  revalidateOwnerSupport()
}

export async function closeSupportTicket(id: string) {
  const { supabase, user } = await requirePlatformAdmin()

  const { error } = await supabase
    .from('support_tickets')
    .update({
      status: 'closed',
      resolved_at: new Date().toISOString(),
      resolved_by: user.id,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)

  if (error) throw new Error(error.message)

  AuditService.log(supabase, 'close_ticket', 'support_ticket', id, {}, user.id)

  revalidateOwnerSupport()
}

function revalidateOwnerSupport() {
  revalidatePath('/owner/support')
}
