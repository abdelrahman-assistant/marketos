'use server'

import { rpc } from '@/lib/api-client'
import type * as H from '@/api/handlers/analytics'
export type { WorkspaceAnalytics, AccountAnalytics, PostAnalytics } from '@/api/handlers/analytics'
type R<F> = F extends (...a: never[]) => Promise<infer T> ? T : never

export async function getWorkspaceAnalytics(workspaceId: string, refresh?: boolean): Promise<R<typeof H.getWorkspaceAnalytics>> {
  return rpc<R<typeof H.getWorkspaceAnalytics>>('analytics', 'getWorkspaceAnalytics', workspaceId, refresh)
}
