'use server'

import { revalidatePath } from 'next/cache'
import { rpc } from '@/lib/api-client'
import { safe, type ActionResult } from '@/lib/action-result'
import type * as H from '@/api/handlers/planner'
export type { PlannerOverview, PlannerClient } from '@/api/handlers/planner'
type R<F> = F extends (...a: never[]) => Promise<infer T> ? T : never

export async function getPlannerOverview(month?: string): Promise<R<typeof H.getPlannerOverview>> {
  return rpc<R<typeof H.getPlannerOverview>>('planner', 'getPlannerOverview', month)
}

export async function setMonthlyQuota(workspaceId: string, quota: number | null): Promise<ActionResult<R<typeof H.setMonthlyQuota>>> {
  return safe(async () => {
    const r = await rpc<R<typeof H.setMonthlyQuota>>('planner', 'setMonthlyQuota', workspaceId, quota)
    revalidatePath('/workspace/planner')
    return r
  })
}
