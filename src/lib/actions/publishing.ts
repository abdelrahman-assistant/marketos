'use server'

import { rpc } from '@/lib/api-client'
import type * as H from '@/api/handlers/publishing'
type R<F> = F extends (...a: never[]) => Promise<infer T> ? T : never

export type PublishingState = R<typeof H.getPublishingState>

export async function getPublishingState(workspaceId: string): Promise<PublishingState> {
  return rpc<PublishingState>('publishing', 'getPublishingState', workspaceId)
}
export async function savePublishingConnection(workspaceId: string, provider: string, values: Record<string, string>): Promise<void> {
  await rpc('publishing', 'saveConnection', workspaceId, provider, values)
}
export async function removePublishingConnection(workspaceId: string, provider: string): Promise<void> {
  await rpc('publishing', 'removeConnection', workspaceId, provider)
}
export async function testPublishingConnection(workspaceId: string, provider: string): Promise<{ ok: boolean; account?: string; error?: string }> {
  return rpc('publishing', 'testConnection', workspaceId, provider)
}
export async function setActivePublisher(workspaceId: string, provider: string | null): Promise<void> {
  await rpc('publishing', 'setActiveProvider', workspaceId, provider)
}
export async function schedulePublishPost(workspaceId: string, input: { text: string; scheduledFor: string; contentId?: string | null }): Promise<{ id: string }> {
  return rpc('publishing', 'schedulePost', workspaceId, input)
}
export async function cancelPublishJob(workspaceId: string, jobId: string): Promise<void> {
  await rpc('publishing', 'cancelJob', workspaceId, jobId)
}
export async function retryPublishJob(workspaceId: string, jobId: string): Promise<void> {
  await rpc('publishing', 'retryJob', workspaceId, jobId)
}
