'use server'

import { rpc } from '@/lib/api-client'
import { safe, type ActionResult } from '@/lib/action-result'
import type * as H from '@/api/handlers/ai'

export type AiState = Awaited<ReturnType<typeof H.getAiState>>

export async function getAiState(): Promise<ActionResult<AiState>> {
  return safe(() => rpc<AiState>('ai', 'getAiState'))
}
export async function saveAiProvider(input: { id?: string; name: string; baseUrl: string; apiKey?: string; enabled?: boolean }): Promise<ActionResult<{ id: string }>> {
  return safe(() => rpc<{ id: string }>('ai', 'saveAiProvider', input))
}
export async function deleteAiProvider(providerId: string): Promise<ActionResult<null>> {
  return safe(async () => { await rpc('ai', 'deleteAiProvider', providerId); return null })
}
export async function addAiModel(providerId: string, input: { modelId: string; label?: string }): Promise<ActionResult<null>> {
  return safe(async () => { await rpc('ai', 'addAiModel', providerId, input); return null })
}
export async function removeAiModel(modelRowId: string): Promise<ActionResult<null>> {
  return safe(async () => { await rpc('ai', 'removeAiModel', modelRowId); return null })
}
export async function setDefaultAiModel(modelRowId: string): Promise<ActionResult<null>> {
  return safe(async () => { await rpc('ai', 'setDefaultAiModel', modelRowId); return null })
}
export async function testAiProvider(providerId: string): Promise<ActionResult<{ ok: boolean; error?: string }>> {
  return safe(() => rpc<{ ok: boolean; error?: string }>('ai', 'testAiProvider', providerId))
}

export async function getAiAvailable(workspaceId: string): Promise<ActionResult<{ available: boolean }>> {
  return safe(() => rpc<{ available: boolean }>('ai', 'getAiAvailable', workspaceId))
}
// These two return errors as data: Next hides thrown server-action messages in production.
export async function improveText(contentId: string, input: { field: 'title' | 'caption'; text: string; platform?: string }): Promise<{ suggestion?: string; error?: string }> {
  try { return await rpc<{ suggestion: string }>('ai', 'improveText', contentId, input) } catch (e) { return { error: e instanceof Error ? e.message : 'AI request failed' } }
}
export type ContentVersionRow = Awaited<ReturnType<typeof H.listContentVersions>>[number]
export async function listContentVersions(contentId: string): Promise<ActionResult<ContentVersionRow[]>> {
  return safe(() => rpc<ContentVersionRow[]>('ai', 'listContentVersions', contentId))
}
export async function askAboutContent(workspaceId: string, question: string): Promise<{ answer?: string; scope?: 'workspace' | 'mine'; error?: string }> {
  try { return await rpc<{ answer: string; scope: 'workspace' | 'mine' }>('ai', 'askAboutContent', workspaceId, question) } catch (e) { return { error: e instanceof Error ? e.message : 'AI request failed' } }
}
