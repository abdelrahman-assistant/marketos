'use server'

import { revalidatePath } from 'next/cache'
import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { requirePlatformAdmin } from './admin-workspaces'
import type { WebhookLog, WebhookLogListParams } from '@/types/admin-webhooks'

const MAX_PAYLOAD_SIZE = 10240

export async function logWebhook(params: {
  eventType: string
  direction: 'incoming' | 'outgoing'
  payload: unknown
  response?: unknown
  status?: string
  errorMessage?: string
}) {
  try {
    const cookieStore = await cookies()
    const supabase = createClient(cookieStore)

    const payloadStr = JSON.stringify(params.payload)
    const payload = payloadStr.length > MAX_PAYLOAD_SIZE
      ? JSON.parse(payloadStr.slice(0, MAX_PAYLOAD_SIZE))
      : params.payload

    let response: unknown = params.response
    if (response) {
      const respStr = JSON.stringify(response)
      if (respStr.length > MAX_PAYLOAD_SIZE) {
        response = JSON.parse(respStr.slice(0, MAX_PAYLOAD_SIZE))
      }
    }

    const { error } = await supabase.from('webhook_logs').insert({
      event_type: params.eventType,
      direction: params.direction,
      payload,
      response: response || null,
      status: params.status || null,
      error_message: params.errorMessage || null,
    })

    if (error) console.error('logWebhook error:', error)
  } catch (err) {
    console.error('logWebhook exception:', err)
  }
}

export async function getWebhookLogsList(
  params: WebhookLogListParams = {},
): Promise<{ data: WebhookLog[]; total: number }> {
  const { supabase } = await requirePlatformAdmin()

  const page = params.page || 1
  const pageSize = params.pageSize || 20
  const offset = (page - 1) * pageSize

  let query = supabase
    .from('webhook_logs')
    .select('*', { count: 'exact' })

  if (params.event_type) {
    query = query.eq('event_type', params.event_type)
  }

  if (params.direction) {
    query = query.eq('direction', params.direction)
  }

  if (params.status) {
    query = query.eq('status', params.status)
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

  return { data: (data || []) as WebhookLog[], total: count || 0 }
}

export async function getDistinctWebhookEventTypes(): Promise<string[]> {
  const { supabase } = await requirePlatformAdmin()

  const { data } = await supabase
    .from('webhook_logs')
    .select('event_type')
    .order('event_type')

  const types = new Set<string>()
  for (const row of data || []) {
    if (row.event_type) types.add(row.event_type)
  }

  return Array.from(types).sort()
}
