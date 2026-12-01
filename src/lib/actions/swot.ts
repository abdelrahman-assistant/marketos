'use server'

import { revalidatePath } from 'next/cache'
import { rpc } from '@/lib/api-client'
import { safe, type ActionResult } from '@/lib/action-result'
import type * as H from '@/api/handlers/swot'

import type { SwotCard, SwotCategory } from '@/types'
import type { SwotCardInput, GenerateStrategyResult } from '@/api/handlers/swot'
export type { SwotCardInput, AdminStrategyDoc, GenerateStrategyResult } from '@/api/handlers/swot'
type R<F> = F extends (...a: never[]) => Promise<infer T> ? T : never

export async function listSwotCards(workspaceId: string): Promise<ActionResult<R<typeof H.listSwotCards>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.listSwotCards>>('swot', 'listSwotCards', workspaceId)
    return result
  })
}

export async function getPublicSwotCards(workspaceId: string): Promise<ActionResult<R<typeof H.getPublicSwotCards>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.getPublicSwotCards>>('swot', 'getPublicSwotCards', workspaceId)
    return result
  })
}

export async function createSwotCard(workspaceId: string, input: SwotCardInput): Promise<ActionResult<R<typeof H.createSwotCard>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.createSwotCard>>('swot', 'createSwotCard', workspaceId, input)
  revalidatePath('/swot')
    return result
  })
}

export async function updateSwotCard(
  cardId: string,
  patch: Partial<SwotCardInput>,
): Promise<ActionResult<R<typeof H.updateSwotCard>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.updateSwotCard>>('swot', 'updateSwotCard', cardId, patch)
  revalidatePath('/swot')
    return result
  })
}

export async function softDeleteSwotCard(cardId: string): Promise<ActionResult<R<typeof H.softDeleteSwotCard>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.softDeleteSwotCard>>('swot', 'softDeleteSwotCard', cardId)
  revalidatePath('/swot')
    return result
  })
}

export async function reorderSwotCards(workspaceId: string, category: SwotCategory, orderedIds: string[]): Promise<ActionResult<R<typeof H.reorderSwotCards>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.reorderSwotCards>>('swot', 'reorderSwotCards', workspaceId, category, orderedIds)
  revalidatePath('/swot')
    return result
  })
}

export async function moveSwotCard(cardId: string, category: SwotCategory): Promise<ActionResult<R<typeof H.moveSwotCard>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.moveSwotCard>>('swot', 'moveSwotCard', cardId, category)
  revalidatePath('/swot')
    return result
  })
}

export async function exportSwotCards(workspaceId: string): Promise<ActionResult<R<typeof H.exportSwotCards>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.exportSwotCards>>('swot', 'exportSwotCards', workspaceId)
    return result
  })
}

export async function generateStrategyFromSwot(workspaceId: string): Promise<ActionResult<R<typeof H.generateStrategyFromSwot>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.generateStrategyFromSwot>>('swot', 'generateStrategyFromSwot', workspaceId)
  revalidatePath('/strategy')
    return result
  })
}

