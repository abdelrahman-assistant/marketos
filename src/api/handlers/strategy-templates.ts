
import type { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { mapStrategyTemplate as toStrategyTemplate } from '@/lib/mappers'
import { createStrategy } from './strategy'
import type { StrategyTemplate } from '@/types'


import type { ApiCtx } from '../context'
import { requireUserCtx, requireWorkspaceAccessCtx, requireWorkspaceOwnerCtx } from '../guards'
import type { Handler } from '../rpc'
export async function listTemplates(ctx: ApiCtx | null, workspaceId: string): Promise<StrategyTemplate[]> {
  await requireWorkspaceAccessCtx(ctx, workspaceId)

  const templates = await prisma.strategyTemplate.findMany({ take: 500,
    where: { OR: [{ isSystem: true }, { workspaceId }] },
    orderBy: [{ isSystem: 'desc' }, { updatedAt: 'desc' }],
  })

  return templates.map(toStrategyTemplate)
}

export async function listTemplatesSummary(ctx: ApiCtx | null, workspaceId: string): Promise<StrategyTemplate[]> {
  await requireWorkspaceAccessCtx(ctx, workspaceId)

  const templates = await prisma.strategyTemplate.findMany({ take: 500,
    where: { OR: [{ isSystem: true }, { workspaceId }] },
    select: {
      id: true,
      workspaceId: true,
      name: true,
      category: true,
      emoji: true,
      description: true,
      isFavorite: true,
      isSystem: true,
      createdAt: true,
      updatedAt: true,
      content: true,
      metadata: true,
    },
    orderBy: [{ isSystem: 'desc' }, { updatedAt: 'desc' }],
  })

  return templates.map(toStrategyTemplate)
}

export async function createStrategyFromTemplate(ctx: ApiCtx | null, workspaceId: string, templateId: string) {
  await requireWorkspaceOwnerCtx(ctx, workspaceId)

  const template = await prisma.strategyTemplate.findUnique({ where: { id: templateId } })
  if (!template) throw new Error('Template not found')
  if (template.workspaceId && template.workspaceId !== workspaceId) throw new Error('Forbidden')

  return createStrategy(ctx, workspaceId, {
    title: template.name,
    emoji: template.emoji,
    content: template.content as unknown as Record<string, unknown> | null,
  })
}

export async function createTemplate(ctx: ApiCtx | null, 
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
  await requireWorkspaceOwnerCtx(ctx, workspaceId)

  const inserted = await prisma.strategyTemplate.create({
    data: {
      workspaceId,
      name: data.name,
      category: data.category,
      emoji: data.emoji,
      description: data.description,
      content: data.content as unknown as Prisma.InputJsonValue,
      metadata: (data.metadata ?? {}) as unknown as Prisma.InputJsonValue,
      isSystem: false,
    } as unknown as Prisma.StrategyTemplateCreateInput,
  })
  return toStrategyTemplate(inserted)
}

export async function duplicateTemplate(ctx: ApiCtx | null, templateId: string) {
  const { user } = requireUserCtx(ctx)

  const template = await prisma.strategyTemplate.findUnique({ where: { id: templateId } })
  if (!template) throw new Error('Template not found')

  const workspaceId = template.workspaceId || (await resolveWorkspaceForSystemTemplate(user.id))
  if (!workspaceId) throw new Error('Template not found')
  await requireWorkspaceOwnerCtx(ctx, workspaceId)

  const inserted = await prisma.strategyTemplate.create({
    data: {
      workspaceId,
      name: `${template.name} (نسخة)`,
      category: template.category,
      emoji: template.emoji,
      description: template.description,
      content: template.content as Prisma.InputJsonValue,
      metadata: (template.metadata ?? {}) as Prisma.InputJsonValue,
      isFavorite: false,
      isSystem: false,
    },
  })
  return toStrategyTemplate(inserted)
}

async function resolveWorkspaceForSystemTemplate(userId: string): Promise<string | null> {
  const workspace = await prisma.workspace.findFirst({
    where: { ownerId: userId },
    select: { id: true },
  })
  return workspace?.id ?? null
}

export async function deleteTemplate(ctx: ApiCtx | null, templateId: string) {
  requireUserCtx(ctx)

  const template = await prisma.strategyTemplate.findUnique({
    where: { id: templateId },
    select: { workspaceId: true },
  })

  if (!template) throw new Error('Template not found')
  if (template.workspaceId === null) throw new Error('System templates cannot be deleted')

  await requireWorkspaceOwnerCtx(ctx, template.workspaceId)

  // NOTE: the schema has no `deleted_at` column on strategy_templates, so this
  // is a permanent delete (matching the prior no-op soft delete).
  await prisma.strategyTemplate.delete({ where: { id: templateId } })
}

export async function toggleFavoriteTemplate(ctx: ApiCtx | null, templateId: string) {
  requireUserCtx(ctx)

  const template = await prisma.strategyTemplate.findUnique({
    where: { id: templateId },
    select: { workspaceId: true, isFavorite: true },
  })

  if (!template) throw new Error('Template not found')
  if (template.workspaceId) await requireWorkspaceOwnerCtx(ctx, template.workspaceId)

  await prisma.strategyTemplate.update({
    where: { id: templateId },
    data: { isFavorite: !template.isFavorite, updatedAt: new Date() },
  })
}

export async function exportTemplate(ctx: ApiCtx | null, templateId: string) {
  requireUserCtx(ctx)

  const template = await prisma.strategyTemplate.findUnique({ where: { id: templateId } })
  if (!template) throw new Error('Template not found')
  if (template.workspaceId) await requireWorkspaceOwnerCtx(ctx, template.workspaceId)

  return {
    name: template.name,
    category: template.category,
    emoji: template.emoji,
    description: template.description,
    content: template.content as Record<string, unknown> | null,
    metadata: (template.metadata as Record<string, unknown>) ?? {},
  }
}

export async function importTemplate(ctx: ApiCtx | null, 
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
  await requireWorkspaceOwnerCtx(ctx, workspaceId)
  return createTemplate(ctx, workspaceId, payload)
}

export const strategyTemplatesHandlers: Record<string, Handler> = {
  listTemplates: listTemplates as unknown as Handler,
  listTemplatesSummary: listTemplatesSummary as unknown as Handler,
  createStrategyFromTemplate: createStrategyFromTemplate as unknown as Handler,
  createTemplate: createTemplate as unknown as Handler,
  duplicateTemplate: duplicateTemplate as unknown as Handler,
  deleteTemplate: deleteTemplate as unknown as Handler,
  toggleFavoriteTemplate: toggleFavoriteTemplate as unknown as Handler,
  exportTemplate: exportTemplate as unknown as Handler,
  importTemplate: importTemplate as unknown as Handler,
}
