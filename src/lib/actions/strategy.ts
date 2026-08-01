'use server'

import { revalidatePath } from 'next/cache'
import { requireUser, requireWorkspaceOwner } from '@/lib/actions/auth'
import type { Strategy, StrategyVersion } from '@/types'

export async function listStrategies(workspaceId: string): Promise<Strategy[]> {
  await requireWorkspaceOwner(workspaceId)
  const { supabase } = await requireUser()

  const { data, error } = await supabase
    .from('strategy')
    .select('*')
    .eq('workspace_id', workspaceId)
    .is('deleted_at', null)
    .order('updated_at', { ascending: false })

  if (error) throw new Error(error.message)
  return (data as Strategy[]) || []
}

export async function getStrategy(workspaceId: string) {
  await requireWorkspaceOwner(workspaceId)
  const { supabase } = await requireUser()

  const { data, error } = await supabase
    .from('strategy')
    .select('*')
    .eq('workspace_id', workspaceId)
    .is('deleted_at', null)
    .order('updated_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (error) throw new Error(error.message)
  return data as Strategy | null
}

export async function getStrategyById(id: string) {
  const { supabase, user } = await requireUser()

  const { data: strategy, error } = await supabase
    .from('strategy')
    .select('*')
    .eq('id', id)
    .is('deleted_at', null)
    .single()

  if (error || !strategy) throw new Error('Strategy not found')

  const { data: workspace } = await supabase
    .from('workspaces')
    .select('owner_id')
    .eq('id', strategy.workspace_id)
    .single()

  if (!workspace || workspace.owner_id !== user.id) throw new Error('Forbidden')
  return strategy as Strategy
}

export async function deleteStrategy(id: string) {
  const { supabase } = await requireUser()

  const { data: strategy } = await supabase
    .from('strategy')
    .select('workspace_id')
    .eq('id', id)
    .single()

  if (!strategy) throw new Error('Strategy not found')
  await requireWorkspaceOwner(strategy.workspace_id)

  const { error } = await supabase
    .from('strategy')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', id)

  if (error) throw new Error(error.message)
  revalidatePath('/strategy')
}

export async function createStrategy(
  workspaceId: string,
  data: Partial<Strategy>,
) {
  await requireWorkspaceOwner(workspaceId)
  const { supabase, user } = await requireUser()

  const metadata: Record<string, unknown> = user.user_metadata ?? {}
  const displayName =
    (metadata.display_name as string) ||
    (metadata.full_name as string) ||
    user.email?.split('@')[0] ||
    'Owner'

  const { data: inserted, error } = await supabase
    .from('strategy')
    .insert({
      workspace_id: workspaceId,
      created_by: user.id,
      created_by_name: displayName,
      ...data,
    })
    .select()
    .single()

  if (error) throw new Error(error.message)
  revalidatePath('/strategy')
  return inserted as Strategy
}

export async function updateStrategy(id: string, updates: Partial<Strategy>) {
  const { supabase } = await requireUser()

  const { data: strategy } = await supabase
    .from('strategy')
    .select('workspace_id')
    .eq('id', id)
    .single()

  if (!strategy) throw new Error('Strategy not found')
  await requireWorkspaceOwner(strategy.workspace_id)

  const { error } = await supabase
    .from('strategy')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id)

  if (error) throw new Error(error.message)
  revalidatePath('/strategy')
}

export async function markStrategyComplete(id: string) {
  const { supabase } = await requireUser()

  const { data: strategy } = await supabase
    .from('strategy')
    .select('workspace_id')
    .eq('id', id)
    .single()

  if (!strategy) throw new Error('Strategy not found')
  await requireWorkspaceOwner(strategy.workspace_id)

  const { error } = await supabase
    .from('strategy')
    .update({ is_complete: true, updated_at: new Date().toISOString() })
    .eq('id', id)

  if (error) throw new Error(error.message)
  revalidatePath('/strategy')
}

async function snapshotVersion(strategyId: string, status?: string) {
  const { supabase, user } = await requireUser()

  const { data: strategy } = await supabase
    .from('strategy')
    .select('title, content, status')
    .eq('id', strategyId)
    .single()

  if (!strategy) throw new Error('Strategy not found')

  const { data: versions } = await supabase
    .from('strategy_versions')
    .select('version')
    .eq('strategy_id', strategyId)
    .order('version', { ascending: false })
    .limit(1)

  const nextVersion = (versions?.[0]?.version ?? 0) + 1

  const { error } = await supabase.from('strategy_versions').insert({
    strategy_id: strategyId,
    version: nextVersion,
    title: strategy.title,
    content: strategy.content,
    status: status ?? strategy.status ?? 'draft',
    created_by: user.id,
  })

  if (error) throw new Error(error.message)
}

export async function snapshotStrategyVersion(strategyId: string) {
  await snapshotVersion(strategyId)
}

export type StrategyMetadataFields = Partial<Pick<
  Strategy,
  | 'campaign' | 'objective' | 'target_audience' | 'primary_persona'
  | 'pain_points' | 'goals_text' | 'kpis' | 'duration'
  | 'competitors' | 'channels' | 'publishing_frequency' | 'tone_of_voice'
  | 'brand_personality' | 'writing_style' | 'cta_style' | 'language'
  | 'tags' | 'brand_name' | 'logo_url' | 'industry'
  | 'collaborators' | 'status'
>>

export async function updateStrategyMetadata(id: string, updates: StrategyMetadataFields) {
  const { supabase } = await requireUser()

  const { data: strategy } = await supabase
    .from('strategy')
    .select('workspace_id')
    .eq('id', id)
    .single()

  if (!strategy) throw new Error('Strategy not found')
  await requireWorkspaceOwner(strategy.workspace_id)

  const { error } = await supabase
    .from('strategy')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id)

  if (error) throw new Error(error.message)
}

export async function updateStrategyContent(
  id: string,
  updates: { title?: string; content?: Record<string, unknown> | null; emoji?: string; tags?: string[] },
) {
  const { supabase } = await requireUser()

  const { data: strategy } = await supabase
    .from('strategy')
    .select('workspace_id')
    .eq('id', id)
    .single()

  if (!strategy) throw new Error('Strategy not found')
  await requireWorkspaceOwner(strategy.workspace_id)

  const { error } = await supabase
    .from('strategy')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id)

  if (error) throw new Error(error.message)
}

export async function saveStrategyDraft(id: string) {
  const { supabase } = await requireUser()

  const { data: strategy } = await supabase
    .from('strategy')
    .select('workspace_id, status')
    .eq('id', id)
    .single()

  if (!strategy) throw new Error('Strategy not found')
  await requireWorkspaceOwner(strategy.workspace_id)

  await snapshotVersion(id, 'draft')
  const { error } = await supabase
    .from('strategy')
    .update({ status: 'draft', updated_at: new Date().toISOString() })
    .eq('id', id)

  if (error) throw new Error(error.message)
  revalidatePath('/strategy')
}

export async function archiveStrategy(id: string) {
  const { supabase } = await requireUser()

  const { data: strategy } = await supabase
    .from('strategy')
    .select('workspace_id')
    .eq('id', id)
    .single()

  if (!strategy) throw new Error('Strategy not found')
  await requireWorkspaceOwner(strategy.workspace_id)

  const { error } = await supabase
    .from('strategy')
    .update({ status: 'archived', archived_at: new Date().toISOString(), updated_at: new Date().toISOString() })
    .eq('id', id)

  if (error) throw new Error(error.message)
  revalidatePath('/strategy')
}

export async function restoreStrategy(id: string) {
  const { supabase } = await requireUser()

  const { data: strategy } = await supabase
    .from('strategy')
    .select('workspace_id')
    .eq('id', id)
    .single()

  if (!strategy) throw new Error('Strategy not found')
  await requireWorkspaceOwner(strategy.workspace_id)

  const { error } = await supabase
    .from('strategy')
    .update({ status: 'draft', archived_at: null, updated_at: new Date().toISOString() })
    .eq('id', id)

  if (error) throw new Error(error.message)
  revalidatePath('/strategy')
}

export async function listStrategyVersions(id: string): Promise<StrategyVersion[]> {
  const { supabase, user } = await requireUser()

  const { data: strategy } = await supabase
    .from('strategy')
    .select('workspace_id')
    .eq('id', id)
    .single()

  if (!strategy) throw new Error('Strategy not found')

  const { data: workspace } = await supabase
    .from('workspaces')
    .select('owner_id')
    .eq('id', strategy.workspace_id)
    .single()

  if (!workspace || workspace.owner_id !== user.id) throw new Error('Forbidden')

  const { data, error } = await supabase
    .from('strategy_versions')
    .select('*')
    .eq('strategy_id', id)
    .order('version', { ascending: false })

  if (error) throw new Error(error.message)
  return (data as StrategyVersion[]) || []
}

export async function restoreStrategyVersion(strategyId: string, versionId: string) {
  const { supabase, user } = await requireUser()

  const { data: strategy } = await supabase
    .from('strategy')
    .select('workspace_id')
    .eq('id', strategyId)
    .single()

  if (!strategy) throw new Error('Strategy not found')

  const { data: workspace } = await supabase
    .from('workspaces')
    .select('owner_id')
    .eq('id', strategy.workspace_id)
    .single()

  if (!workspace || workspace.owner_id !== user.id) throw new Error('Forbidden')

  const { data: version, error } = await supabase
    .from('strategy_versions')
    .select('*')
    .eq('id', versionId)
    .eq('strategy_id', strategyId)
    .single()

  if (error || !version) throw new Error('Version not found')

  await snapshotVersion(strategyId)

  const { error: updateError } = await supabase
    .from('strategy')
    .update({
      title: version.title,
      content: version.content,
      updated_at: new Date().toISOString(),
    })
    .eq('id', strategyId)

  if (updateError) throw new Error(updateError.message)
  revalidatePath('/strategy')
}
