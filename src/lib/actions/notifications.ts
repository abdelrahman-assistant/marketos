'use server'

import { requireUser } from '@/lib/actions/auth'
import { createAdminClient } from '@/lib/supabase/server'

export interface AppNotification {
  id: string
  workspace_id: string
  user_id: string
  type: 'info' | 'success' | 'error' | 'warning'
  title: string
  body: string | null
  link: string | null
  is_read: boolean
  created_at: string
}

export async function createNotification(params: {
  workspaceId: string
  userId: string
  type?: AppNotification['type']
  title: string
  body?: string
  link?: string
}) {
  const admin = createAdminClient()

  const { error } = await admin.from('notifications').insert({
    workspace_id: params.workspaceId,
    user_id: params.userId,
    type: params.type || 'info',
    title: params.title,
    body: params.body || null,
    link: params.link || null,
  })

  if (error) console.error('Failed to create notification:', error.message)
}

export async function getNotifications(workspaceId: string, limit = 50): Promise<AppNotification[]> {
  const { supabase, user } = await requireUser()

  const { data } = await supabase
    .from('notifications')
    .select('*')
    .eq('workspace_id', workspaceId)
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(limit)

  return (data as AppNotification[]) || []
}

export async function getUnreadNotificationsCount(workspaceId: string): Promise<number> {
  const { supabase, user } = await requireUser()

  const { count } = await supabase
    .from('notifications')
    .select('*', { count: 'exact', head: true })
    .eq('workspace_id', workspaceId)
    .eq('user_id', user.id)
    .eq('is_read', false)

  return count || 0
}

export async function markAllNotificationsRead(workspaceId: string) {
  const { supabase, user } = await requireUser()

  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('workspace_id', workspaceId)
    .eq('user_id', user.id)
    .eq('is_read', false)

  if (error) throw new Error(error.message)
}
