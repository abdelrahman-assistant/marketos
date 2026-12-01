'use server'

import { revalidatePath } from 'next/cache'
import { rpc } from '@/lib/api-client'
import { safe, type ActionResult } from '@/lib/action-result'
import type * as H from '@/api/handlers/planning'

import type { PlanningItem } from '@/types'
import type { CreatePlanningItemData } from '@/api/handlers/planning'
export type { CreatePlanningItemData } from '@/api/handlers/planning'
type R<F> = F extends (...a: never[]) => Promise<infer T> ? T : never

export async function listPlanningItems(documentId: string): Promise<ActionResult<R<typeof H.listPlanningItems>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.listPlanningItems>>('planning', 'listPlanningItems', documentId)
    return result
  })
}

export async function createPlanningItem(
  documentId: string,
  data: CreatePlanningItemData = {},
): Promise<ActionResult<R<typeof H.createPlanningItem>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.createPlanningItem>>('planning', 'createPlanningItem', documentId, data)
  revalidatePath('/planning')
    return result
  })
}

export async function updatePlanningItem(
  id: string,
  updates: Partial<PlanningItem>,
): Promise<ActionResult<R<typeof H.updatePlanningItem>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.updatePlanningItem>>('planning', 'updatePlanningItem', id, updates)
  revalidatePath('/planning')
    return result
  })
}

export async function deletePlanningItem(id: string): Promise<ActionResult<R<typeof H.deletePlanningItem>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.deletePlanningItem>>('planning', 'deletePlanningItem', id)
  revalidatePath('/planning')
    return result
  })
}

export async function listPlanningItemsInRange(
  workspaceId: string,
  start: string,
  end: string,
): Promise<ActionResult<R<typeof H.listPlanningItemsInRange>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.listPlanningItemsInRange>>('planning', 'listPlanningItemsInRange', workspaceId, start, end)
    return result
  })
}

export async function duplicatePlanningItem(id: string): Promise<ActionResult<R<typeof H.duplicatePlanningItem>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.duplicatePlanningItem>>('planning', 'duplicatePlanningItem', id)
  revalidatePath('/planning')
    return result
  })
}

