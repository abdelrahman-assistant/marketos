'use server'


import { rpc } from '@/lib/api-client'
import { safe, type ActionResult } from '@/lib/action-result'
import type * as H from '@/api/handlers/mediaFile'

import type { MediaFileItem } from '@/api/handlers/mediaFile'
export type { MediaFileItem } from '@/api/handlers/mediaFile'
type R<F> = F extends (...a: never[]) => Promise<infer T> ? T : never

export async function getMediaFiles(userId: string): Promise<ActionResult<R<typeof H.getMediaFiles>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.getMediaFiles>>('mediaFile', 'getMediaFiles', userId)
    return result
  })
}

export async function deleteMediaFileHard(id: string, userId: string): Promise<ActionResult<R<typeof H.deleteMediaFileHard>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.deleteMediaFileHard>>('mediaFile', 'deleteMediaFileHard', id, userId)
    return result
  })
}

export async function getMediaFileByShareToken(
  shareToken: string,
): Promise<ActionResult<R<typeof H.getMediaFileByShareToken>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.getMediaFileByShareToken>>('mediaFile', 'getMediaFileByShareToken', shareToken)
    return result
  })
}

