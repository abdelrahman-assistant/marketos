'use server'

import { revalidatePath } from 'next/cache'
import { requireUser } from '@/lib/actions/auth'
import { createAdminClient } from '@/lib/supabase/server'
import type { Strategy, StrategyShare, StrategyVersion } from '@/types'

function generatePublicId(): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789'
  let id = ''
  for (let i = 0; i < 10; i++) {
    id += chars[Math.floor(Math.random() * chars.length)]
  }
  return id
}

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
  return strategy.workspace_id
}

export async function createStrategyShare(strategyId: string): Promise<StrategyShare> {
  await assertOwned(strategyId)
  const { supabase, user } = await requireUser()

  const { data: existing } = await supabase
    .from('strategy_shares')
    .select('*')
    .eq('strategy_id', strategyId)
    .is('revoked_at', null)
    .maybeSingle()

  if (existing) return existing as StrategyShare

  let publicId = generatePublicId()
  for (let attempt = 0; attempt < 5; attempt++) {
    const { data: clash } = await supabase
      .from('strategy_shares')
      .select('id')
      .eq('public_id', publicId)
      .maybeSingle()
    if (!clash) break
    publicId = generatePublicId()
  }

  const { data, error } = await supabase
    .from('strategy_shares')
    .insert({ strategy_id: strategyId, public_id: publicId, created_by: user.id })
    .select()
    .single()

  if (error) throw new Error(error.message)
  revalidatePath('/strategy')
  return data as StrategyShare
}

export async function revokeStrategyShare(shareId: string) {
  const { supabase } = await requireUser()

  const { data: share } = await supabase
    .from('strategy_shares')
    .select('strategy_id')
    .eq('id', shareId)
    .single()

  if (!share) throw new Error('Share not found')
  await assertOwned(share.strategy_id)

  const { error } = await supabase
    .from('strategy_shares')
    .update({ revoked_at: new Date().toISOString() })
    .eq('id', shareId)

  if (error) throw new Error(error.message)
  revalidatePath('/strategy')
}

export async function getStrategyShare(strategyId: string): Promise<StrategyShare | null> {
  await assertOwned(strategyId)
  const { supabase } = await requireUser()

  const { data } = await supabase
    .from('strategy_shares')
    .select('*')
    .eq('strategy_id', strategyId)
    .is('revoked_at', null)
    .maybeSingle()

  return (data as StrategyShare | null) ?? null
}

export interface PublicStrategyData {
  strategy: Strategy
  versionCount: number
  workspace: {
    name: string
    logo_url: string | null
    brand_name: string | null
  }
  authorEmail: string | null
}

export async function getPublicStrategy(publicId: string): Promise<PublicStrategyData | null> {
  const supabase = createAdminClient()

  const { data: share } = await supabase
    .from('strategy_shares')
    .select('strategy_id, revoked_at')
    .eq('public_id', publicId)
    .maybeSingle()

  if (!share || share.revoked_at) return null

  const { data: strategy } = await supabase
    .from('strategy')
    .select('*')
    .eq('id', share.strategy_id)
    .maybeSingle()

  if (!strategy) return null

  const { data: workspace } = await supabase
    .from('workspaces')
    .select('name, brand_name, logo_url')
    .eq('id', strategy.workspace_id)
    .maybeSingle()

  let authorEmail: string | null = null
  if (strategy.created_by_name) {
    authorEmail = strategy.created_by_name
  }

  const { count } = await supabase
    .from('strategy_versions')
    .select('id', { count: 'exact', head: true })
    .eq('strategy_id', strategy.id)

  return {
    strategy: strategy as Strategy,
    versionCount: count ?? 0,
    workspace: {
      name: workspace?.name ?? 'Strategy',
      logo_url: workspace?.logo_url ?? null,
      brand_name: workspace?.brand_name ?? null,
    },
    authorEmail,
  }
}

export async function getPublicStrategyVersions(strategyId: string): Promise<StrategyVersion[]> {
  const supabase = createAdminClient()

  const { data, error } = await supabase
    .from('strategy_versions')
    .select('*')
    .eq('strategy_id', strategyId)
    .order('version', { ascending: false })
    .limit(50)

  if (error) throw new Error(error.message)
  return (data as StrategyVersion[]) || []
}
