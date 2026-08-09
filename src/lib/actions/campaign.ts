'use server'

import { revalidatePath } from 'next/cache'
import { requireUser, requireWorkspaceOwner, requireWorkspaceAccess } from '@/lib/actions/auth'
import type { Campaign } from '@/types'

export async function getCampaigns(workspaceId: string) {
  const { supabase } = await requireWorkspaceAccess(workspaceId)

  const { data } = await supabase
    .from('campaigns')
    .select('*')
    .eq('workspace_id', workspaceId)
    .is('deleted_at', null)
    .order('created_at', { ascending: false })

  return (data as Campaign[]) || []
}

export async function getCampaign(id: string) {
  const { supabase } = await requireUser()

  const { data, error } = await supabase
    .from('campaigns')
    .select('*')
    .eq('id', id)
    .single()

  if (error) throw new Error(error.message)
  if (!data) throw new Error('Campaign not found')
  await requireWorkspaceAccess((data as Campaign).workspace_id)

  return data as Campaign
}

export async function createCampaign(workspaceId: string, data: { name: string; goal: string; priority: string; status: string; start_date: string | null; end_date: string | null }) {
  const { supabase } = await requireWorkspaceOwner(workspaceId)

  const { data: inserted, error } = await supabase
    .from('campaigns')
    .insert({ workspace_id: workspaceId, name: data.name, goal: data.goal, priority: data.priority, status: data.status, start_date: data.start_date, end_date: data.end_date })
    .select()
    .single()

  if (error) throw new Error(error.message)
  revalidatePath('/planning')
  return inserted as Campaign
}

export async function updateCampaign(id: string, updates: { name?: string; goal?: string; priority?: string; status?: string; start_date?: string | null; end_date?: string | null }) {
  const { supabase } = await requireUser()

  const { data: campaign } = await supabase
    .from('campaigns')
    .select('workspace_id')
    .eq('id', id)
    .single()

  if (!campaign) throw new Error('Campaign not found')
  await requireWorkspaceOwner(campaign.workspace_id)

  const { error } = await supabase
    .from('campaigns')
    .update({ name: updates.name, goal: updates.goal, priority: updates.priority, status: updates.status, start_date: updates.start_date, end_date: updates.end_date, updated_at: new Date().toISOString() })
    .eq('id', id)

  if (error) throw new Error(error.message)
  revalidatePath('/planning')
}

export async function deleteCampaign(id: string) {
  const { supabase } = await requireUser()

  const { data: campaign } = await supabase
    .from('campaigns')
    .select('workspace_id')
    .eq('id', id)
    .single()

  if (!campaign) throw new Error('Campaign not found')
  await requireWorkspaceOwner(campaign.workspace_id)

  const { error } = await supabase
    .from('campaigns')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', id)

  if (error) throw new Error(error.message)
  revalidatePath('/planning')
}

export async function getCampaignPostCounts(workspaceId: string) {
  const { supabase } = await requireWorkspaceAccess(workspaceId)

  const { data } = await supabase
    .from('content')
    .select('campaign_id')
    .eq('workspace_id', workspaceId)
    .is('deleted_at', null)
    .not('campaign_id', 'is', null)

  if (!data) return {} as Record<string, number>

  const counts: Record<string, number> = {}
  for (const row of data as { campaign_id: string }[]) {
    counts[row.campaign_id] = (counts[row.campaign_id] || 0) + 1
  }
  return counts
}
