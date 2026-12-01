'use server'

import { revalidatePath } from 'next/cache'
import { rpc } from '@/lib/api-client'
import { safe, type ActionResult } from '@/lib/action-result'
import type * as H from '@/api/handlers/strategy'

import type { Strategy, StrategyVersion } from '@/types'
import type { StrategyMetadataFields } from '@/api/handlers/strategy'
export type { StrategyMetadataFields } from '@/api/handlers/strategy'
type R<F> = F extends (...a: never[]) => Promise<infer T> ? T : never

export async function listStrategies(workspaceId: string): Promise<ActionResult<R<typeof H.listStrategies>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.listStrategies>>('strategy', 'listStrategies', workspaceId)
    return result
  })
}

export async function getStrategy(workspaceId: string): Promise<ActionResult<R<typeof H.getStrategy>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.getStrategy>>('strategy', 'getStrategy', workspaceId)
    return result
  })
}

export async function getStrategyById(id: string): Promise<ActionResult<R<typeof H.getStrategyById>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.getStrategyById>>('strategy', 'getStrategyById', id)
    return result
  })
}

export async function deleteStrategy(id: string): Promise<ActionResult<R<typeof H.deleteStrategy>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.deleteStrategy>>('strategy', 'deleteStrategy', id)
  revalidatePath('/strategy')
    return result
  })
}

export async function createStrategy(
  workspaceId: string,
  data: Partial<Strategy>,
): Promise<ActionResult<R<typeof H.createStrategy>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.createStrategy>>('strategy', 'createStrategy', workspaceId, data)
  revalidatePath('/strategy')
    return result
  })
}

export async function updateStrategy(id: string, updates: Partial<Strategy>): Promise<ActionResult<R<typeof H.updateStrategy>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.updateStrategy>>('strategy', 'updateStrategy', id, updates)
  revalidatePath('/strategy')
    return result
  })
}

export async function markStrategyComplete(id: string): Promise<ActionResult<R<typeof H.markStrategyComplete>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.markStrategyComplete>>('strategy', 'markStrategyComplete', id)
  revalidatePath('/strategy')
    return result
  })
}

export async function snapshotStrategyVersion(strategyId: string): Promise<ActionResult<R<typeof H.snapshotStrategyVersion>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.snapshotStrategyVersion>>('strategy', 'snapshotStrategyVersion', strategyId)
    return result
  })
}

export async function updateStrategyMetadata(id: string, updates: StrategyMetadataFields): Promise<ActionResult<R<typeof H.updateStrategyMetadata>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.updateStrategyMetadata>>('strategy', 'updateStrategyMetadata', id, updates)
    return result
  })
}

export async function updateStrategyContent(
  id: string,
  updates: { title?: string; content?: Record<string, unknown> | null; emoji?: string; tags?: string[] },
): Promise<ActionResult<R<typeof H.updateStrategyContent>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.updateStrategyContent>>('strategy', 'updateStrategyContent', id, updates)
    return result
  })
}

export async function saveStrategyDraft(id: string): Promise<ActionResult<R<typeof H.saveStrategyDraft>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.saveStrategyDraft>>('strategy', 'saveStrategyDraft', id)
  revalidatePath('/strategy')
    return result
  })
}

export async function archiveStrategy(id: string): Promise<ActionResult<R<typeof H.archiveStrategy>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.archiveStrategy>>('strategy', 'archiveStrategy', id)
  revalidatePath('/strategy')
    return result
  })
}

export async function restoreStrategy(id: string): Promise<ActionResult<R<typeof H.restoreStrategy>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.restoreStrategy>>('strategy', 'restoreStrategy', id)
  revalidatePath('/strategy')
    return result
  })
}

export async function listStrategyVersions(id: string): Promise<ActionResult<R<typeof H.listStrategyVersions>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.listStrategyVersions>>('strategy', 'listStrategyVersions', id)
    return result
  })
}

export async function restoreStrategyVersion(strategyId: string, versionId: string): Promise<ActionResult<R<typeof H.restoreStrategyVersion>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.restoreStrategyVersion>>('strategy', 'restoreStrategyVersion', strategyId, versionId)
  revalidatePath('/strategy')
    return result
  })
}

