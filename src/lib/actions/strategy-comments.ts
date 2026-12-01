'use server'


import { rpc } from '@/lib/api-client'
import { safe, type ActionResult } from '@/lib/action-result'
import type * as H from '@/api/handlers/strategy-comments'

import type { StrategyComment } from '@/types'
type R<F> = F extends (...a: never[]) => Promise<infer T> ? T : never

export async function listStrategyComments(strategyId: string): Promise<ActionResult<R<typeof H.listStrategyComments>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.listStrategyComments>>('strategy-comments', 'listStrategyComments', strategyId)
    return result
  })
}

export async function addStrategyComment(
  strategyId: string,
  input: { text: string; selection?: Record<string, unknown> | null; parent_id?: string | null },
): Promise<ActionResult<R<typeof H.addStrategyComment>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.addStrategyComment>>('strategy-comments', 'addStrategyComment', strategyId, input)
    return result
  })
}

export async function resolveStrategyComment(commentId: string, resolved: boolean): Promise<ActionResult<R<typeof H.resolveStrategyComment>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.resolveStrategyComment>>('strategy-comments', 'resolveStrategyComment', commentId, resolved)
    return result
  })
}

export async function deleteStrategyComment(commentId: string): Promise<ActionResult<R<typeof H.deleteStrategyComment>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.deleteStrategyComment>>('strategy-comments', 'deleteStrategyComment', commentId)
    return result
  })
}

