'use server'

import { revalidatePath } from 'next/cache'
import { rpc } from '@/lib/api-client'
import { safe, type ActionResult } from '@/lib/action-result'
import type * as H from '@/api/handlers/client-approval'
type R<F> = F extends (...a: never[]) => Promise<infer T> ? T : never

export async function getClientApproval(contentId: string): Promise<ActionResult<R<typeof H.getClientApproval>>> {
  return safe(() => rpc<R<typeof H.getClientApproval>>('client-approval', 'getClientApproval', contentId))
}

export async function setClientApproval(contentId: string, opts: { enabled: boolean; autoApproveHours?: number | null; clientEmail?: string | null }): Promise<ActionResult<R<typeof H.setClientApproval>>> {
  return safe(async () => {
    const r = await rpc<R<typeof H.setClientApproval>>('client-approval', 'setClientApproval', contentId, opts)
    revalidatePath('/content')
    return r
  })
}

export async function getPublicApprovalState(publicId: string): Promise<ActionResult<R<typeof H.getPublicApprovalState>>> {
  return safe(() => rpc<R<typeof H.getPublicApprovalState>>('client-approval', 'getPublicApprovalState', publicId))
}

export async function submitClientDecision(publicId: string, decision: 'approved' | 'changes_requested', comment?: string, clientName?: string): Promise<ActionResult<R<typeof H.submitClientDecision>>> {
  return safe(() => rpc<R<typeof H.submitClientDecision>>('client-approval', 'submitClientDecision', publicId, decision, comment, clientName))
}
