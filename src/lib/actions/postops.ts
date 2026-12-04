'use server'

import { rpc } from '@/lib/api-client'
import type * as H from '@/api/handlers/postops'
type R<F> = F extends (...a: never[]) => Promise<infer T> ? T : never

export async function getUnpublishInfo(workspaceId: string, contentId: string): Promise<R<typeof H.getUnpublishInfo>> {
  return rpc<R<typeof H.getUnpublishInfo>>('postops', 'getUnpublishInfo', workspaceId, contentId)
}
export async function unpublishContent(workspaceId: string, contentId: string) {
  return rpc<R<typeof H.unpublishContent>>('postops', 'unpublishContent', workspaceId, contentId)
}
