'use server'

import { rpc } from '@/lib/api-client'
import { safe, type ActionResult } from '@/lib/action-result'
import type * as H from '@/api/handlers/social'

export type SocialState = Awaited<ReturnType<typeof H.getSocialState>>

export async function getSocialState(workspaceId: string): Promise<ActionResult<SocialState>> {
  return safe(() => rpc<SocialState>('social', 'getSocialState', workspaceId))
}
export async function connectBluesky(workspaceId: string, handle: string, appPassword: string): Promise<ActionResult<null>> {
  return safe(async () => { await rpc('social', 'connectBluesky', workspaceId, handle, appPassword); return null })
}
export async function disconnectSocialAccount(workspaceId: string, accountId: string): Promise<ActionResult<null>> {
  return safe(async () => { await rpc('social', 'disconnectAccount', workspaceId, accountId); return null })
}
export async function scheduleSocialPost(workspaceId: string, input: { accountId: string; text: string; scheduledFor: string; mediaUrls?: string[]; contentId?: string; options?: { firstComment?: string; story?: boolean; settings?: Record<string, string | boolean | number> } }): Promise<ActionResult<{ id: string }>> {
  return safe(() => rpc<{ id: string }>('social', 'scheduleSocialPost', workspaceId, input))
}
export async function cancelSocialJob(workspaceId: string, jobId: string): Promise<ActionResult<null>> {
  return safe(async () => { await rpc('social', 'cancelSocialJob', workspaceId, jobId); return null })
}
export async function retrySocialJob(workspaceId: string, jobId: string): Promise<ActionResult<null>> {
  return safe(async () => { await rpc('social', 'retrySocialJob', workspaceId, jobId); return null })
}

export type PlatformPublishingRow = Awaited<ReturnType<typeof H.getPlatformPublishing>>[number]
export async function getPlatformPublishing(): Promise<ActionResult<PlatformPublishingRow[]>> {
  return safe(() => rpc<PlatformPublishingRow[]>('social', 'getPlatformPublishing'))
}
export async function setPlatformPublishing(network: string, input: { provider: string; enabled: boolean }): Promise<ActionResult<null>> {
  return safe(async () => { await rpc('social', 'setPlatformPublishing', network, input); return null })
}

export type LinkedinPageState = Awaited<ReturnType<typeof H.getLinkedinPage>>

export async function getLinkedinPage(workspaceId: string): Promise<ActionResult<LinkedinPageState>> {
  return safe(() => rpc<LinkedinPageState>('social', 'getLinkedinPage', workspaceId))
}

export async function setLinkedinPage(workspaceId: string, pageId: string | null): Promise<ActionResult<{ selectedPageId: string | null; selectedPageName: string | null }>> {
  return safe(() => rpc<{ selectedPageId: string | null; selectedPageName: string | null }>('social', 'setLinkedinPage', workspaceId, pageId))
}

export type FacebookPageState = Awaited<ReturnType<typeof H.getFacebookPage>>

export async function getFacebookPage(workspaceId: string): Promise<ActionResult<FacebookPageState>> {
  return safe(() => rpc<FacebookPageState>('social', 'getFacebookPage', workspaceId))
}

export async function setFacebookPage(workspaceId: string, pageId: string): Promise<ActionResult<{ selectedPageId: string | null; selectedPageName: string | null }>> {
  return safe(() => rpc<{ selectedPageId: string | null; selectedPageName: string | null }>('social', 'setFacebookPage', workspaceId, pageId))
}
