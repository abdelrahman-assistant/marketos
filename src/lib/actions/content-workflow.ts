'use server'

import { revalidatePath } from 'next/cache'
import { rpc } from '@/lib/api-client'
import { safe, type ActionResult } from '@/lib/action-result'
import type * as H from '@/api/handlers/content-workflow'

import type { ContentRow, ContentWorkflowResult } from '@/api/handlers/content-workflow'
export type { ContentRow, ContentWorkflowResult } from '@/api/handlers/content-workflow'
type R<F> = F extends (...a: never[]) => Promise<infer T> ? T : never

export async function submitContentForReview(contentId: string): Promise<ActionResult<R<typeof H.submitContentForReview>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.submitContentForReview>>('content-workflow', 'submitContentForReview', contentId)
    return result
  })
}

export async function requestContentChanges(
  contentId: string,
  notes: string,
): Promise<ActionResult<R<typeof H.requestContentChanges>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.requestContentChanges>>('content-workflow', 'requestContentChanges', contentId, notes)
  revalidatePath('/content')
  revalidatePath('/planning')
    return result
  })
}

export async function approveContent(contentId: string): Promise<ActionResult<R<typeof H.approveContent>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.approveContent>>('content-workflow', 'approveContent', contentId)
  revalidatePath('/content')
  revalidatePath('/planning')
    return result
  })
}

export async function markContentReady(contentId: string): Promise<ActionResult<R<typeof H.markContentReady>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.markContentReady>>('content-workflow', 'markContentReady', contentId)
    return result
  })
}

export async function getReviewQueue(workspaceId: string): Promise<ActionResult<R<typeof H.getReviewQueue>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.getReviewQueue>>('content-workflow', 'getReviewQueue', workspaceId)
    return result
  })
}

