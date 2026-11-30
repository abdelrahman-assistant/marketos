'use server'

import { rpc } from '@/lib/api-client'
import type * as H from '@/api/handlers/ai'

export type AiState = Awaited<ReturnType<typeof H.getAiState>>

export async function getAiState(): Promise<AiState> {
  return rpc<AiState>('ai', 'getAiState')
}
export async function saveAiProvider(input: { id?: string; name: string; baseUrl: string; apiKey?: string; enabled?: boolean }): Promise<{ id: string }> {
  return rpc<{ id: string }>('ai', 'saveAiProvider', input)
}
export async function deleteAiProvider(providerId: string): Promise<void> {
  await rpc('ai', 'deleteAiProvider', providerId)
}
export async function addAiModel(providerId: string, input: { modelId: string; label?: string }): Promise<void> {
  await rpc('ai', 'addAiModel', providerId, input)
}
export async function removeAiModel(modelRowId: string): Promise<void> {
  await rpc('ai', 'removeAiModel', modelRowId)
}
export async function setDefaultAiModel(modelRowId: string): Promise<void> {
  await rpc('ai', 'setDefaultAiModel', modelRowId)
}
export async function testAiProvider(providerId: string): Promise<{ ok: boolean; error?: string }> {
  return rpc<{ ok: boolean; error?: string }>('ai', 'testAiProvider', providerId)
}

export async function getAiAvailable(workspaceId: string): Promise<{ available: boolean }> {
  return rpc<{ available: boolean }>('ai', 'getAiAvailable', workspaceId)
}
// These two return errors as data: Next hides thrown server-action messages in production.
export async function improveText(contentId: string, input: { field: 'title' | 'caption'; text: string; platform?: string }): Promise<{ suggestion?: string; error?: string }> {
  try { return await rpc<{ suggestion: string }>('ai', 'improveText', contentId, input) } catch (e) { return { error: e instanceof Error ? e.message : 'AI request failed' } }
}
export type ContentVersionRow = Awaited<ReturnType<typeof H.listContentVersions>>[number]
export async function listContentVersions(contentId: string): Promise<ContentVersionRow[]> {
  return rpc<ContentVersionRow[]>('ai', 'listContentVersions', contentId)
}
export async function askAboutContent(workspaceId: string, question: string): Promise<{ answer?: string; scope?: 'workspace' | 'mine'; error?: string }> {
  try { return await rpc<{ answer: string; scope: 'workspace' | 'mine' }>('ai', 'askAboutContent', workspaceId, question) } catch (e) { return { error: e instanceof Error ? e.message : 'AI request failed' } }
}
