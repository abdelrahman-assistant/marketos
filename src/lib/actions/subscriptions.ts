'use server'

import { revalidatePath } from 'next/cache'
import { rpc } from '@/lib/api-client'
import { safe, type ActionResult } from '@/lib/action-result'
import type * as H from '@/api/handlers/subscriptions'
import type { Plan } from '@/types'
import type { WorkspacePlanInfo } from '@/api/handlers/subscriptions'
export type { WorkspacePlanInfo, SubWithPlan } from '@/api/handlers/subscriptions'
type R<F> = F extends (...a: never[]) => Promise<infer T> ? T : never

export async function getWorkspacePlanInfo(workspaceId: string): Promise<ActionResult<R<typeof H.getWorkspacePlanInfo>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.getWorkspacePlanInfo>>('subscriptions', 'getWorkspacePlanInfo', workspaceId)
    return result
  })
}

export async function getPlans(): Promise<ActionResult<R<typeof H.getPlans>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.getPlans>>('subscriptions', 'getPlans')
    return result
  })
}

export async function createLead(email: string, planName: string): Promise<ActionResult<R<typeof H.createLead>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.createLead>>('subscriptions', 'createLead', email, planName)
    return result
  })
}

export async function cancelWorkspaceSubscription(workspaceId: string): Promise<ActionResult<R<typeof H.cancelWorkspaceSubscription>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.cancelWorkspaceSubscription>>('subscriptions', 'cancelWorkspaceSubscription', workspaceId)
  revalidatePath('/', 'layout')
    return result
  })
}

