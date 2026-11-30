'use server'

import { rpc } from '@/lib/api-client'
import type * as H from '@/api/handlers/social'

export type SocialState = Awaited<ReturnType<typeof H.getSocialState>>

export async function getSocialState(workspaceId: string): Promise<SocialState> {
  return rpc<SocialState>('social', 'getSocialState', workspaceId)
}
export async function connectBluesky(workspaceId: string, handle: string, appPassword: string): Promise<void> {
  await rpc('social', 'connectBluesky', workspaceId, handle, appPassword)
}
export async function disconnectSocialAccount(workspaceId: string, accountId: string): Promise<void> {
  await rpc('social', 'disconnectAccount', workspaceId, accountId)
}
export async function scheduleSocialPost(workspaceId: string, input: { accountId: string; text: string; scheduledFor: string; mediaUrls?: string[]; contentId?: string }): Promise<{ id: string }> {
  return rpc<{ id: string }>('social', 'scheduleSocialPost', workspaceId, input)
}
export async function cancelSocialJob(workspaceId: string, jobId: string): Promise<void> {
  await rpc('social', 'cancelSocialJob', workspaceId, jobId)
}
export async function retrySocialJob(workspaceId: string, jobId: string): Promise<void> {
  await rpc('social', 'retrySocialJob', workspaceId, jobId)
}

export type PlatformPublishingRow = Awaited<ReturnType<typeof H.getPlatformPublishing>>[number]
export async function getPlatformPublishing(): Promise<PlatformPublishingRow[]> {
  return rpc<PlatformPublishingRow[]>('social', 'getPlatformPublishing')
}
export async function setPlatformPublishing(network: string, input: { provider: string; enabled: boolean }): Promise<void> {
  await rpc('social', 'setPlatformPublishing', network, input)
}
