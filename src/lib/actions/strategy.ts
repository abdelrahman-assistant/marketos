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

export async function createStrategy(
  workspaceId: string,
  data: Partial<Strategy>,
) {
  await requireWorkspaceOwner(workspaceId)
  const { supabase, user } = await requireUser()

  const { data: inserted, error } = await supabase
    .from('strategy')
    .insert({
      workspace_id: workspaceId,
      created_by: user.id,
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

async function snapshotVersion(strategyId: string) {
  const { supabase, user } = await requireUser()

  const { data: strategy } = await supabase
    .from('strategy')
    .select('title, content')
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
    created_by: user.id,
  })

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

  await snapshotVersion(id)
  const { error } = await supabase
    .from('strategy')
    .update({ status: 'draft', updated_at: new Date().toISOString() })
    .eq('id', id)

  if (error) throw new Error(error.message)
  revalidatePath('/strategy')
}

export async function publishStrategy(id: string) {
  const { supabase } = await requireUser()

  const { data: strategy } = await supabase
    .from('strategy')
    .select('workspace_id, status')
    .eq('id', id)
    .single()

  if (!strategy) throw new Error('Strategy not found')
  await requireWorkspaceOwner(strategy.workspace_id)

  await snapshotVersion(id)
  const { error } = await supabase
    .from('strategy')
    .update({
      status: 'published',
      published_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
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
