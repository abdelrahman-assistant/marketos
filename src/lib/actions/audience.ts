'use server'

import { rpc } from '@/lib/api-client'
import type * as H from '@/api/handlers/audience'
export type { WorkspaceAudience, ChannelAudience } from '@/api/handlers/audience'
type R<F> = F extends (...a: never[]) => Promise<infer T> ? T : never

export async function getWorkspaceAudience(workspaceId: string, refresh?: boolean): Promise<R<typeof H.getWorkspaceAudience>> {
  return rpc<R<typeof H.getWorkspaceAudience>>('audience', 'getWorkspaceAudience', workspaceId, refresh)
}
