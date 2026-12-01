'use server'

import { revalidatePath } from 'next/cache'
import { rpc } from '@/lib/api-client'
import { safe, type ActionResult } from '@/lib/action-result'
import type * as H from '@/api/handlers/planning-documents'
import type { PlanningDocument, PlanningItem, PlanningShare } from '@/types'
import type { PlanningDocumentWithCount, CreatePlanningDocumentData, PublicPlanningData } from '@/api/handlers/planning-documents'
export type { PlanningDocumentWithCount, CreatePlanningDocumentData, PublicPlanningData } from '@/api/handlers/planning-documents'
type R<F> = F extends (...a: never[]) => Promise<infer T> ? T : never

export async function listPlanningDocuments(workspaceId: string): Promise<ActionResult<R<typeof H.listPlanningDocuments>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.listPlanningDocuments>>('planning-documents', 'listPlanningDocuments', workspaceId)
    return result
  })
}

export async function getPlanningDocument(id: string): Promise<ActionResult<R<typeof H.getPlanningDocument>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.getPlanningDocument>>('planning-documents', 'getPlanningDocument', id)
    return result
  })
}

export async function createPlanningDocument(
  workspaceId: string,
  data: CreatePlanningDocumentData,
): Promise<ActionResult<R<typeof H.createPlanningDocument>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.createPlanningDocument>>('planning-documents', 'createPlanningDocument', workspaceId, data)
  revalidatePath('/planning')
    return result
  })
}

export async function duplicatePlanningDocument(id: string): Promise<ActionResult<R<typeof H.duplicatePlanningDocument>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.duplicatePlanningDocument>>('planning-documents', 'duplicatePlanningDocument', id)
  revalidatePath('/planning')
    return result
  })
}

export async function renamePlanningDocument(id: string, name: string): Promise<ActionResult<R<typeof H.renamePlanningDocument>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.renamePlanningDocument>>('planning-documents', 'renamePlanningDocument', id, name)
  revalidatePath('/planning')
    return result
  })
}

export async function deletePlanningDocument(id: string): Promise<ActionResult<R<typeof H.deletePlanningDocument>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.deletePlanningDocument>>('planning-documents', 'deletePlanningDocument', id)
  revalidatePath('/planning')
    return result
  })
}

export async function createPlanningShare(documentId: string): Promise<ActionResult<R<typeof H.createPlanningShare>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.createPlanningShare>>('planning-documents', 'createPlanningShare', documentId)
  revalidatePath('/planning')
    return result
  })
}

export async function getPlanningShare(documentId: string): Promise<ActionResult<R<typeof H.getPlanningShare>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.getPlanningShare>>('planning-documents', 'getPlanningShare', documentId)
    return result
  })
}

export async function revokePlanningShare(shareId: string): Promise<ActionResult<R<typeof H.revokePlanningShare>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.revokePlanningShare>>('planning-documents', 'revokePlanningShare', shareId)
  revalidatePath('/planning')
    return result
  })
}

export async function getPublicPlanning(publicId: string): Promise<ActionResult<R<typeof H.getPublicPlanning>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.getPublicPlanning>>('planning-documents', 'getPublicPlanning', publicId)
    return result
  })
}

export async function getPublicPlanningItems(documentId: string): Promise<ActionResult<R<typeof H.getPublicPlanningItems>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.getPublicPlanningItems>>('planning-documents', 'getPublicPlanningItems', documentId)
    return result
  })
}

export async function getPublicWorkspaceBrand(workspaceId: string): Promise<ActionResult<R<typeof H.getPublicWorkspaceBrand>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.getPublicWorkspaceBrand>>('planning-documents', 'getPublicWorkspaceBrand', workspaceId)
    return result
  })
}

