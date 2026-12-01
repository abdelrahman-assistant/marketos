'use server'

import { rpc } from '@/lib/api-client'
import { safe, type ActionResult } from '@/lib/action-result'
import type * as H from '@/api/handlers/publishing'
type R<F> = F extends (...a: never[]) => Promise<infer T> ? T : never

export type PublishingState = R<typeof H.getPublishingState>

export async function getPublishingState(workspaceId: string): Promise<ActionResult<PublishingState>> {
  return safe(() => rpc<PublishingState>('publishing', 'getPublishingState', workspaceId))
}
export async function savePublishingConnection(workspaceId: string, provider: string, values: Record<string, string>): Promise<ActionResult<null>> {
  return safe(async () => { await rpc('publishing', 'saveConnection', workspaceId, provider, values); return null })
}
export async function removePublishingConnection(workspaceId: string, provider: string): Promise<ActionResult<null>> {
  return safe(async () => { await rpc('publishing', 'removeConnection', workspaceId, provider); return null })
}
export async function testPublishingConnection(workspaceId: string, provider: string): Promise<ActionResult<{ ok: boolean; account?: string; error?: string }>> {
  return safe(() => rpc('publishing', 'testConnection', workspaceId, provider))
}
export async function setActivePublisher(workspaceId: string, provider: string | null): Promise<ActionResult<null>> {
  return safe(async () => { await rpc('publishing', 'setActiveProvider', workspaceId, provider); return null })
}
export async function schedulePublishPost(workspaceId: string, input: { text: string; scheduledFor: string; contentId?: string | null }): Promise<ActionResult<{ id: string }>> {
  return safe(() => rpc('publishing', 'schedulePost', workspaceId, input))
}
export async function cancelPublishJob(workspaceId: string, jobId: string): Promise<ActionResult<null>> {
  return safe(async () => { await rpc('publishing', 'cancelJob', workspaceId, jobId); return null })
}
export async function retryPublishJob(workspaceId: string, jobId: string): Promise<ActionResult<null>> {
  return safe(async () => { await rpc('publishing', 'retryJob', workspaceId, jobId); return null })
}
