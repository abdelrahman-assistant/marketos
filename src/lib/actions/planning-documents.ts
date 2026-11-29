'use server'

import { revalidatePath } from 'next/cache'
import { rpc } from '@/lib/api-client'
import type * as H from '@/api/handlers/planning-documents'
import type { PlanningDocument, PlanningItem, PlanningShare } from '@/types'
import type { PlanningDocumentWithCount, CreatePlanningDocumentData, PublicPlanningData } from '@/api/handlers/planning-documents'
export type { PlanningDocumentWithCount, CreatePlanningDocumentData, PublicPlanningData } from '@/api/handlers/planning-documents'
type R<F> = F extends (...a: never[]) => Promise<infer T> ? T : never

export async function listPlanningDocuments(workspaceId: string): Promise<PlanningDocumentWithCount[]> {
  const result = await rpc<R<typeof H.listPlanningDocuments>>('planning-documents', 'listPlanningDocuments', workspaceId)
  return result
}

export async function getPlanningDocument(id: string): Promise<PlanningDocument | null> {
  const result = await rpc<R<typeof H.getPlanningDocument>>('planning-documents', 'getPlanningDocument', id)
  return result
}

export async function createPlanningDocument(
  workspaceId: string,
  data: CreatePlanningDocumentData,
): Promise<PlanningDocument> {
  const result = await rpc<R<typeof H.createPlanningDocument>>('planning-documents', 'createPlanningDocument', workspaceId, data)
  revalidatePath('/planning')
  return result
}

export async function duplicatePlanningDocument(id: string): Promise<PlanningDocument> {
  const result = await rpc<R<typeof H.duplicatePlanningDocument>>('planning-documents', 'duplicatePlanningDocument', id)
  revalidatePath('/planning')
  return result
}

export async function renamePlanningDocument(id: string, name: string) {
  const result = await rpc<R<typeof H.renamePlanningDocument>>('planning-documents', 'renamePlanningDocument', id, name)
  revalidatePath('/planning')
  return result
}

export async function deletePlanningDocument(id: string) {
  const result = await rpc<R<typeof H.deletePlanningDocument>>('planning-documents', 'deletePlanningDocument', id)
  revalidatePath('/planning')
  return result
}

export async function createPlanningShare(documentId: string): Promise<PlanningShare> {
  const result = await rpc<R<typeof H.createPlanningShare>>('planning-documents', 'createPlanningShare', documentId)
  revalidatePath('/planning')
  return result
}

export async function getPlanningShare(documentId: string): Promise<PlanningShare | null> {
  const result = await rpc<R<typeof H.getPlanningShare>>('planning-documents', 'getPlanningShare', documentId)
  return result
}

export async function revokePlanningShare(shareId: string) {
  const result = await rpc<R<typeof H.revokePlanningShare>>('planning-documents', 'revokePlanningShare', shareId)
  revalidatePath('/planning')
  return result
}

export async function getPublicPlanning(publicId: string): Promise<PublicPlanningData | null> {
  const result = await rpc<R<typeof H.getPublicPlanning>>('planning-documents', 'getPublicPlanning', publicId)
  return result
}

export async function getPublicPlanningItems(documentId: string): Promise<PlanningItem[]> {
  const result = await rpc<R<typeof H.getPublicPlanningItems>>('planning-documents', 'getPublicPlanningItems', documentId)
  return result
}

export async function getPublicWorkspaceBrand(workspaceId: string) {
  const result = await rpc<R<typeof H.getPublicWorkspaceBrand>>('planning-documents', 'getPublicWorkspaceBrand', workspaceId)
  return result
}

