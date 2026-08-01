'use server'

import { requireUser } from '@/lib/actions/auth'
import type { StrategyComment } from '@/types'

async function assertOwned(strategyId: string) {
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
}

export async function listStrategyComments(strategyId: string): Promise<StrategyComment[]> {
  const { supabase } = await requireUser()
  await assertOwned(strategyId)

  const { data, error } = await supabase
    .from('strategy_comments')
    .select('*')
    .eq('strategy_id', strategyId)
    .order('created_at', { ascending: false })

  if (error) throw new Error(error.message)
  return (data as StrategyComment[]) || []
}

export async function addStrategyComment(
  strategyId: string,
  input: { text: string; selection?: Record<string, unknown> | null; parent_id?: string | null },
) {
  const { supabase, user } = await requireUser()
  await assertOwned(strategyId)

  const { data, error } = await supabase
    .from('strategy_comments')
    .insert({
      strategy_id: strategyId,
      user_id: user.id,
      text: input.text,
      selection: input.selection ?? null,
      parent_id: input.parent_id ?? null,
    })
    .select()
    .single()

  if (error) throw new Error(error.message)
  return data as StrategyComment
}

export async function resolveStrategyComment(commentId: string, resolved: boolean) {
  const { supabase } = await requireUser()

  const { data: comment } = await supabase
    .from('strategy_comments')
    .select('strategy_id')
    .eq('id', commentId)
    .single()

  if (!comment) throw new Error('Comment not found')
  await assertOwned(comment.strategy_id)

  const { error } = await supabase
    .from('strategy_comments')
    .update({ resolved_at: resolved ? new Date().toISOString() : null })
    .eq('id', commentId)

  if (error) throw new Error(error.message)
}

export async function deleteStrategyComment(commentId: string) {
  const { supabase } = await requireUser()

  const { data: comment } = await supabase
    .from('strategy_comments')
    .select('strategy_id')
    .eq('id', commentId)
    .single()

  if (!comment) throw new Error('Comment not found')
  await assertOwned(comment.strategy_id)

  const { error } = await supabase
    .from('strategy_comments')
    .delete()
    .eq('id', commentId)

  if (error) throw new Error(error.message)
}
