'use server'

import { revalidatePath } from 'next/cache'
import { rpc } from '@/lib/api-client'
import type * as H from '@/api/handlers/billing'
import type { Plan } from '@/types'
import type { CurrentPlanInfo } from '@/api/handlers/billing'
export type { CurrentPlanInfo } from '@/api/handlers/billing'
type R<F> = F extends (...a: never[]) => Promise<infer T> ? T : never

export async function getCurrentPlanInfo(): Promise<CurrentPlanInfo> {
  const result = await rpc<R<typeof H.getCurrentPlanInfo>>('billing', 'getCurrentPlanInfo')
  return result
}

export async function getPlans(): Promise<Plan[]> {
  const result = await rpc<R<typeof H.getPlans>>('billing', 'getPlans')
  return result
}

export async function createLead(email: string, planName: string) {
  const result = await rpc<R<typeof H.createLead>>('billing', 'createLead', email, planName)
  return result
}

export async function checkWorkspaceCreationLimit() {
  const result = await rpc<R<typeof H.checkWorkspaceCreationLimit>>('billing', 'checkWorkspaceCreationLimit')
  return result
}

export async function checkMonthlyPostLimit(workspaceId: string) {
  const result = await rpc<R<typeof H.checkMonthlyPostLimit>>('billing', 'checkMonthlyPostLimit', workspaceId)
  return result
}

export async function cancelSubscription() {
  const result = await rpc<R<typeof H.cancelSubscription>>('billing', 'cancelSubscription')
  revalidatePath('/', 'layout')
  return result
}

export async function reactivateSubscription() {
  const result = await rpc<R<typeof H.reactivateSubscription>>('billing', 'reactivateSubscription')
  revalidatePath('/', 'layout')
  return result
}

