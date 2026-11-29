'use server'

import { revalidatePath } from 'next/cache'
import { rpc } from '@/lib/api-client'
import type * as H from '@/api/handlers/strategy-templates'

import type { StrategyTemplate } from '@/types'
type R<F> = F extends (...a: never[]) => Promise<infer T> ? T : never

export async function listTemplates(workspaceId: string): Promise<StrategyTemplate[]> {
  const result = await rpc<R<typeof H.listTemplates>>('strategy-templates', 'listTemplates', workspaceId)
  return result
}

export async function listTemplatesSummary(workspaceId: string): Promise<StrategyTemplate[]> {
  const result = await rpc<R<typeof H.listTemplatesSummary>>('strategy-templates', 'listTemplatesSummary', workspaceId)
  return result
}

export async function createStrategyFromTemplate(workspaceId: string, templateId: string) {
  const result = await rpc<R<typeof H.createStrategyFromTemplate>>('strategy-templates', 'createStrategyFromTemplate', workspaceId, templateId)
  return result
}

export async function createTemplate(
  workspaceId: string,
  data: {
    name: string
    category: string
    emoji: string
    description: string
    content: Record<string, unknown> | null
    metadata?: Record<string, unknown>
  },
) {
  const result = await rpc<R<typeof H.createTemplate>>('strategy-templates', 'createTemplate', workspaceId, data)
  revalidatePath('/strategy/templates')
  return result
}

export async function duplicateTemplate(templateId: string) {
  const result = await rpc<R<typeof H.duplicateTemplate>>('strategy-templates', 'duplicateTemplate', templateId)
  revalidatePath('/strategy/templates')
  return result
}

export async function deleteTemplate(templateId: string) {
  const result = await rpc<R<typeof H.deleteTemplate>>('strategy-templates', 'deleteTemplate', templateId)
  revalidatePath('/strategy/templates')
  return result
}

export async function toggleFavoriteTemplate(templateId: string) {
  const result = await rpc<R<typeof H.toggleFavoriteTemplate>>('strategy-templates', 'toggleFavoriteTemplate', templateId)
  revalidatePath('/strategy/templates')
  return result
}

export async function exportTemplate(templateId: string) {
  const result = await rpc<R<typeof H.exportTemplate>>('strategy-templates', 'exportTemplate', templateId)
  return result
}

export async function importTemplate(
  workspaceId: string,
  payload: {
    name: string
    category: string
    emoji: string
    description: string
    content: Record<string, unknown> | null
    metadata?: Record<string, unknown>
  },
) {
  const result = await rpc<R<typeof H.importTemplate>>('strategy-templates', 'importTemplate', workspaceId, payload)
  return result
}

