'use server'

import { rpc } from '@/lib/api-client'
import type * as H from '@/api/handlers/ai'

export type AiState = Awaited<ReturnType<typeof H.getAiState>>

export async function getAiState(workspaceId: string): Promise<AiState> {
  return rpc<AiState>('ai', 'getAiState', workspaceId)
}
export async function saveAiProvider(workspaceId: string, input: { id?: string; name: string; baseUrl: string; apiKey?: string; enabled?: boolean }): Promise<{ id: string }> {
  return rpc<{ id: string }>('ai', 'saveAiProvider', workspaceId, input)
}
export async function deleteAiProvider(workspaceId: string, providerId: string): Promise<void> {
  await rpc('ai', 'deleteAiProvider', workspaceId, providerId)
}
export async function addAiModel(workspaceId: string, providerId: string, input: { modelId: string; label?: string }): Promise<void> {
  await rpc('ai', 'addAiModel', workspaceId, providerId, input)
}
export async function removeAiModel(workspaceId: string, modelRowId: string): Promise<void> {
  await rpc('ai', 'removeAiModel', workspaceId, modelRowId)
}
export async function setDefaultAiModel(workspaceId: string, modelRowId: string): Promise<void> {
  await rpc('ai', 'setDefaultAiModel', workspaceId, modelRowId)
}
export async function testAiProvider(workspaceId: string, providerId: string): Promise<{ ok: boolean; error?: string }> {
  return rpc<{ ok: boolean; error?: string }>('ai', 'testAiProvider', workspaceId, providerId)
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
