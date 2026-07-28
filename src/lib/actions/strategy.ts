'use server'

import { revalidatePath } from 'next/cache'
import { requireUser, requireWorkspaceOwner } from '@/lib/actions/auth'
import type { Strategy } from '@/types'

export async function getStrategy(workspaceId: string) {
  await requireWorkspaceOwner(workspaceId)
  const { supabase } = await requireUser()

  const { data, error } = await supabase
    .from('strategy')
    .select('*')
    .eq('workspace_id', workspaceId)
    .maybeSingle()

  if (error) throw new Error(error.message)
  return data as Strategy | null
}

export async function createStrategy(
  workspaceId: string,
  data: Partial<Strategy>,
) {
  await requireWorkspaceOwner(workspaceId)
  const { supabase } = await requireUser()

  const { data: inserted, error } = await supabase
    .from('strategy')
    .insert({ workspace_id: workspaceId, ...data })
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
