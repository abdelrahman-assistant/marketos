'use server'

import { revalidatePath } from 'next/cache'
import { rpc } from '@/lib/api-client'
import { safe, type ActionResult } from '@/lib/action-result'
import type * as H from '@/api/handlers/strategy-templates'

import type { StrategyTemplate } from '@/types'
type R<F> = F extends (...a: never[]) => Promise<infer T> ? T : never

export async function listTemplates(workspaceId: string): Promise<ActionResult<R<typeof H.listTemplates>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.listTemplates>>('strategy-templates', 'listTemplates', workspaceId)
    return result
  })
}

export async function listTemplatesSummary(workspaceId: string): Promise<ActionResult<R<typeof H.listTemplatesSummary>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.listTemplatesSummary>>('strategy-templates', 'listTemplatesSummary', workspaceId)
    return result
  })
}

export async function createStrategyFromTemplate(workspaceId: string, templateId: string): Promise<ActionResult<R<typeof H.createStrategyFromTemplate>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.createStrategyFromTemplate>>('strategy-templates', 'createStrategyFromTemplate', workspaceId, templateId)
    return result
  })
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
): Promise<ActionResult<R<typeof H.createTemplate>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.createTemplate>>('strategy-templates', 'createTemplate', workspaceId, data)
  revalidatePath('/strategy/templates')
    return result
  })
}

export async function duplicateTemplate(templateId: string): Promise<ActionResult<R<typeof H.duplicateTemplate>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.duplicateTemplate>>('strategy-templates', 'duplicateTemplate', templateId)
  revalidatePath('/strategy/templates')
    return result
  })
}

export async function deleteTemplate(templateId: string): Promise<ActionResult<R<typeof H.deleteTemplate>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.deleteTemplate>>('strategy-templates', 'deleteTemplate', templateId)
  revalidatePath('/strategy/templates')
    return result
  })
}

export async function toggleFavoriteTemplate(templateId: string): Promise<ActionResult<R<typeof H.toggleFavoriteTemplate>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.toggleFavoriteTemplate>>('strategy-templates', 'toggleFavoriteTemplate', templateId)
  revalidatePath('/strategy/templates')
    return result
  })
}

export async function exportTemplate(templateId: string): Promise<ActionResult<R<typeof H.exportTemplate>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.exportTemplate>>('strategy-templates', 'exportTemplate', templateId)
    return result
  })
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
): Promise<ActionResult<R<typeof H.importTemplate>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.importTemplate>>('strategy-templates', 'importTemplate', workspaceId, payload)
    return result
  })
}

