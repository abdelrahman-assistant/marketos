'use server'

import { revalidatePath } from 'next/cache'
import { rpc } from '@/lib/api-client'
import type * as H from '@/api/handlers/content'
import type { Content } from '@/types'
import type { CreateContentData } from '@/api/handlers/content'
export type { ContentRow, CreateContentData } from '@/api/handlers/content'
type R<F> = F extends (...a: never[]) => Promise<infer T> ? T : never

export async function getPlannedContent(workspaceId: string, monthStart: string, monthEnd: string) {
  const result = await rpc<R<typeof H.getPlannedContent>>('content', 'getPlannedContent', workspaceId, monthStart, monthEnd)
  return result
}

export async function getContents(workspaceId: string) {
  const result = await rpc<R<typeof H.getContents>>('content', 'getContents', workspaceId)
  return result
}

export async function getContent(id: string) {
  const result = await rpc<R<typeof H.getContent>>('content', 'getContent', id)
  return result
}

export async function createContent(workspaceId: string, data: CreateContentData = {}) {
  const result = await rpc<R<typeof H.createContent>>('content', 'createContent', workspaceId, data)
  revalidatePath('/content')
  revalidatePath('/calendar')
  return result
}

export async function duplicateContent(id: string) {
  const result = await rpc<R<typeof H.duplicateContent>>('content', 'duplicateContent', id)
  revalidatePath('/content')
  revalidatePath('/calendar')
  return result
}

export async function updateContent(id: string, updates: Partial<Content>) {
  const result = await rpc<R<typeof H.updateContent>>('content', 'updateContent', id, updates)
  revalidatePath('/content')
  revalidatePath('/calendar')
  revalidatePath('/planning')
  return result
}

export async function softDeleteContent(id: string) {
  const result = await rpc<R<typeof H.softDeleteContent>>('content', 'softDeleteContent', id)
  revalidatePath('/content')
  revalidatePath('/calendar')
  revalidatePath('/planning')
  return result
}

export async function restoreContent(id: string) {
  const result = await rpc<R<typeof H.restoreContent>>('content', 'restoreContent', id)
  revalidatePath('/content')
  return result
}

