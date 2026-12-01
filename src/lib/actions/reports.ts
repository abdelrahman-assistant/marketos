'use server'

import { rpc } from '@/lib/api-client'
import type * as H from '@/api/handlers/reports'
export type { MonthlyReport } from '@/api/handlers/reports'
type R<F> = F extends (...a: never[]) => Promise<infer T> ? T : never

export async function getMonthlyReport(workspaceId: string, month?: string): Promise<R<typeof H.getMonthlyReport>> {
  return rpc<R<typeof H.getMonthlyReport>>('reports', 'getMonthlyReport', workspaceId, month)
}
