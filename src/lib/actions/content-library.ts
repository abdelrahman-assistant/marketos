'use server'

import { revalidatePath } from 'next/cache'
import { rpc } from '@/lib/api-client'
import { safe, type ActionResult } from '@/lib/action-result'
import type * as H from '@/api/handlers/content-library'

import type { ListContentItemsOptions, CreateContentItemData, UpdateContentItemData } from '@/api/handlers/content-library'
export type { ListContentItemsOptions, CreateContentItemData, UpdateContentItemData } from '@/api/handlers/content-library'
type R<F> = F extends (...a: never[]) => Promise<infer T> ? T : never

export async function listContentItems(workspaceId: string, options: ListContentItemsOptions = {}): Promise<ActionResult<R<typeof H.listContentItems>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.listContentItems>>('content-library', 'listContentItems', workspaceId, options)
    return result
  })
}

export async function getContentItem(id: string): Promise<ActionResult<R<typeof H.getContentItem>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.getContentItem>>('content-library', 'getContentItem', id)
    return result
  })
}

export async function createContentItem(workspaceId: string, data: CreateContentItemData): Promise<ActionResult<R<typeof H.createContentItem>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.createContentItem>>('content-library', 'createContentItem', workspaceId, data)
  revalidatePath('/', 'layout')
    return result
  })
}

export async function updateContentItem(id: string, updates: UpdateContentItemData): Promise<ActionResult<R<typeof H.updateContentItem>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.updateContentItem>>('content-library', 'updateContentItem', id, updates)
  revalidatePath('/', 'layout')
    return result
  })
}

export async function deleteContentItem(id: string): Promise<ActionResult<R<typeof H.deleteContentItem>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.deleteContentItem>>('content-library', 'deleteContentItem', id)
  revalidatePath('/', 'layout')
    return result
  })
}

