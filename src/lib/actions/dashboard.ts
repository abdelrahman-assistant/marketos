'use server'

import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import type { Content, Strategy } from '@/types'

export interface DashboardData {
  totalContent: number
  scheduledToday: number
  publishedThisWeek: number
  draftCount: number
  todayContent: Content[]
  recentActivity: Content[]
  strategy: Strategy | null
}

export async function getDashboardData(workspaceId: string): Promise<DashboardData> {
  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)

  const now = new Date()
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString()
  const todayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).toISOString()

  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString()

  const base = () => supabase.from('content').select('*').eq('workspace_id', workspaceId).is('deleted_at', null)

  const [totalRes, todayRes, weekRes, recentRes, strategyRes] = await Promise.all([
    base(),
    base().eq('status', 'scheduled').gte('scheduled_at', todayStart).lt('scheduled_at', todayEnd),
    base().eq('status', 'published').gte('published_at', weekAgo),
    base().not('scheduled_at', 'is', null).order('updated_at', { ascending: false }).limit(5),
    supabase.from('strategy').select('*').eq('workspace_id', workspaceId).maybeSingle(),
  ])

  const total = totalRes.data as Content[] | null
  const today = todayRes.data as Content[] | null
  const week = weekRes.data as Content[] | null
  const recent = recentRes.data as Content[] | null
  const strategy = strategyRes.data as Strategy | null

  const draftCount = total?.filter(
    (c) => c.status === 'draft' || c.status === 'idea' || c.status === 'ready',
  ).length || 0

  return {
    totalContent: total?.length || 0,
    scheduledToday: today?.length || 0,
    publishedThisWeek: week?.length || 0,
    draftCount,
    todayContent: today || [],
    recentActivity: recent || [],
    strategy,
  }
}
