'use server'

import { rpc } from '@/lib/api-client'
import { safe, type ActionResult } from '@/lib/action-result'
import type * as H from '@/api/handlers/connect-links'

export type { ConnectLinkRow, ConnectLinkStatus } from '@/api/handlers/connect-links'
type R<F> = F extends (...a: never[]) => Promise<infer T> ? T : never

export async function createConnectLink(workspaceId: string, network: string): Promise<ActionResult<R<typeof H.createConnectLink>>> {
  return safe(async () => rpc<R<typeof H.createConnectLink>>('connect-links', 'createConnectLink', workspaceId, network))
}

export async function listConnectLinks(workspaceId: string): Promise<ActionResult<R<typeof H.listConnectLinks>>> {
  return safe(async () => rpc<R<typeof H.listConnectLinks>>('connect-links', 'listConnectLinks', workspaceId))
}

export async function revokeConnectLink(workspaceId: string, id: string): Promise<ActionResult<R<typeof H.revokeConnectLink>>> {
  return safe(async () => rpc<R<typeof H.revokeConnectLink>>('connect-links', 'revokeConnectLink', workspaceId, id))
}
