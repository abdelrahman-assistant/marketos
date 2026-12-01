'use server'

import { revalidatePath } from 'next/cache'
import { rpc } from '@/lib/api-client'
import { safe, type ActionResult } from '@/lib/action-result'
import type * as H from '@/api/handlers/billing'
import type { Plan } from '@/types'
import type { CurrentPlanInfo } from '@/api/handlers/billing'
export type { CurrentPlanInfo } from '@/api/handlers/billing'
type R<F> = F extends (...a: never[]) => Promise<infer T> ? T : never

export async function getCurrentPlanInfo(): Promise<ActionResult<R<typeof H.getCurrentPlanInfo>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.getCurrentPlanInfo>>('billing', 'getCurrentPlanInfo')
    return result
  })
}

export async function getPlans(): Promise<ActionResult<R<typeof H.getPlans>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.getPlans>>('billing', 'getPlans')
    return result
  })
}

export async function createLead(email: string, planName: string): Promise<ActionResult<R<typeof H.createLead>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.createLead>>('billing', 'createLead', email, planName)
    return result
  })
}

export async function checkWorkspaceCreationLimit(): Promise<ActionResult<R<typeof H.checkWorkspaceCreationLimit>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.checkWorkspaceCreationLimit>>('billing', 'checkWorkspaceCreationLimit')
    return result
  })
}

export async function checkMonthlyPostLimit(workspaceId: string): Promise<ActionResult<R<typeof H.checkMonthlyPostLimit>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.checkMonthlyPostLimit>>('billing', 'checkMonthlyPostLimit', workspaceId)
    return result
  })
}

export async function cancelSubscription(): Promise<ActionResult<R<typeof H.cancelSubscription>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.cancelSubscription>>('billing', 'cancelSubscription')
  revalidatePath('/', 'layout')
    return result
  })
}

export async function reactivateSubscription(): Promise<ActionResult<R<typeof H.reactivateSubscription>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.reactivateSubscription>>('billing', 'reactivateSubscription')
  revalidatePath('/', 'layout')
    return result
  })
}

