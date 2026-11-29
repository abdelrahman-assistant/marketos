'use server'

import { revalidatePath } from 'next/cache'
import { rpc } from '@/lib/api-client'
import type * as H from '@/api/handlers/strategy-shares'
import type { StrategyShare, StrategyVersion } from '@/types'
import type { PublicStrategyData } from '@/api/handlers/strategy-shares'
export type { PublicStrategyData } from '@/api/handlers/strategy-shares'
type R<F> = F extends (...a: never[]) => Promise<infer T> ? T : never

export async function createStrategyShare(strategyId: string): Promise<StrategyShare> {
  const result = await rpc<R<typeof H.createStrategyShare>>('strategy-shares', 'createStrategyShare', strategyId)
  revalidatePath('/strategy')
  return result
}

export async function revokeStrategyShare(shareId: string) {
  const result = await rpc<R<typeof H.revokeStrategyShare>>('strategy-shares', 'revokeStrategyShare', shareId)
  revalidatePath('/strategy')
  return result
}

export async function getStrategyShare(strategyId: string): Promise<StrategyShare | null> {
  const result = await rpc<R<typeof H.getStrategyShare>>('strategy-shares', 'getStrategyShare', strategyId)
  return result
}

export async function getPublicStrategy(publicId: string): Promise<PublicStrategyData | null> {
  const result = await rpc<R<typeof H.getPublicStrategy>>('strategy-shares', 'getPublicStrategy', publicId)
  return result
}

export async function getPublicStrategyVersions(strategyId: string): Promise<StrategyVersion[]> {
  const result = await rpc<R<typeof H.getPublicStrategyVersions>>('strategy-shares', 'getPublicStrategyVersions', strategyId)
  return result
}

