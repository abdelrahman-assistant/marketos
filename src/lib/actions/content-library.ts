'use server'

import { revalidatePath } from 'next/cache'
import { rpc } from '@/lib/api-client'
import type * as H from '@/api/handlers/content-library'

import type { ListContentItemsOptions, CreateContentItemData, UpdateContentItemData } from '@/api/handlers/content-library'
export type { ListContentItemsOptions, CreateContentItemData, UpdateContentItemData } from '@/api/handlers/content-library'
type R<F> = F extends (...a: never[]) => Promise<infer T> ? T : never

export async function listContentItems(workspaceId: string, options: ListContentItemsOptions = {}) {
  const result = await rpc<R<typeof H.listContentItems>>('content-library', 'listContentItems', workspaceId, options)
  return result
}

export async function getContentItem(id: string) {
  const result = await rpc<R<typeof H.getContentItem>>('content-library', 'getContentItem', id)
  return result
}

export async function createContentItem(workspaceId: string, data: CreateContentItemData) {
  const result = await rpc<R<typeof H.createContentItem>>('content-library', 'createContentItem', workspaceId, data)
  revalidatePath('/', 'layout')
  return result
}

export async function updateContentItem(id: string, updates: UpdateContentItemData) {
  const result = await rpc<R<typeof H.updateContentItem>>('content-library', 'updateContentItem', id, updates)
  revalidatePath('/', 'layout')
  return result
}

export async function deleteContentItem(id: string) {
  const result = await rpc<R<typeof H.deleteContentItem>>('content-library', 'deleteContentItem', id)
  revalidatePath('/', 'layout')
  return result
}

