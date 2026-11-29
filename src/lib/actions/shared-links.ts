'use server'

import { revalidatePath } from 'next/cache'
import { rpc, rpcPublic } from '@/lib/api-client'
import type * as H from '@/api/handlers/shared-links'
import type { SharedLink, Content } from '@/types'
type R<F> = F extends (...a: never[]) => Promise<infer T> ? T : never

export async function getShareLink(workspaceId: string): Promise<SharedLink | null> {
  const result = await rpc<R<typeof H.getShareLink>>('shared-links', 'getShareLink', workspaceId)
  return result
}

export async function createShareLink(workspaceId: string): Promise<SharedLink> {
  const result = await rpc<R<typeof H.createShareLink>>('shared-links', 'createShareLink', workspaceId)
  revalidatePath('/calendar')
  return result
}

export async function toggleShareLink(id: string, isActive: boolean): Promise<void> {
  const result = await rpc<R<typeof H.toggleShareLink>>('shared-links', 'toggleShareLink', id, isActive)
  revalidatePath('/calendar')
  return result
}

export async function getShareLinkBySlug(slug: string) {
  const result = await rpcPublic<R<typeof H.getShareLinkBySlug>>('shared-links', 'getShareLinkBySlug', slug)
  return result
}

export async function getPublicWorkspaceBrand(workspaceId: string) {
  const result = await rpcPublic<R<typeof H.getPublicWorkspaceBrand>>('shared-links', 'getPublicWorkspaceBrand', workspaceId)
  return result
}

export async function getPublicContent(workspaceId: string, start: string, end: string): Promise<Content[]> {
  const result = await rpcPublic<R<typeof H.getPublicContent>>('shared-links', 'getPublicContent', workspaceId, start, end)
  return result
}

