'use server'

import { revalidatePath } from 'next/cache'
import type { Prisma } from '@prisma/client'
import { requireUser, requireWorkspaceOwner, requireWorkspaceAccess } from '@/lib/actions/auth'
import { prisma } from '@/lib/prisma'
import { mapStrategyTemplate as toStrategyTemplate } from '@/lib/mappers'
import { createStrategy } from '@/lib/actions/strategy'
import type { StrategyTemplate } from '@/types'

export async function listTemplates(workspaceId: string): Promise<StrategyTemplate[]> {
  await requireWorkspaceAccess(workspaceId)

  const templates = await prisma.strategyTemplate.findMany({
    where: { OR: [{ isSystem: true }, { workspaceId }] },
    orderBy: [{ isSystem: 'desc' }, { updatedAt: 'desc' }],
  })

  return templates.map(toStrategyTemplate)
}

export async function listTemplatesSummary(workspaceId: string): Promise<StrategyTemplate[]> {
  await requireWorkspaceAccess(workspaceId)

  const templates = await prisma.strategyTemplate.findMany({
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

export async function createStrategyFromTemplate(workspaceId: string, templateId: string) {
  await requireWorkspaceOwner(workspaceId)

  const template = await prisma.strategyTemplate.findUnique({ where: { id: templateId } })
  if (!template) throw new Error('Template not found')
  if (template.workspaceId && template.workspaceId !== workspaceId) throw new Error('Forbidden')

  return createStrategy(workspaceId, {
    title: template.name,
    emoji: template.emoji,
    content: template.content as unknown as Record<string, unknown> | null,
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
) {
  await requireWorkspaceOwner(workspaceId)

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

  revalidatePath('/strategy/templates')
  return toStrategyTemplate(inserted)
}

export async function duplicateTemplate(templateId: string) {
  const { user } = await requireUser()

  const template = await prisma.strategyTemplate.findUnique({ where: { id: templateId } })
  if (!template) throw new Error('Template not found')

  const workspaceId = template.workspaceId || (await resolveWorkspaceForSystemTemplate(user.id))
  if (!workspaceId) throw new Error('Template not found')
  await requireWorkspaceOwner(workspaceId)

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

  revalidatePath('/strategy/templates')
  return toStrategyTemplate(inserted)
}

async function resolveWorkspaceForSystemTemplate(userId: string): Promise<string | null> {
  const workspace = await prisma.workspace.findFirst({
    where: { ownerId: userId },
    select: { id: true },
  })
  return workspace?.id ?? null
}

export async function deleteTemplate(templateId: string) {
  const { user } = await requireUser()

  const template = await prisma.strategyTemplate.findUnique({
    where: { id: templateId },
    select: { workspaceId: true },
  })

  if (!template) throw new Error('Template not found')
  if (template.workspaceId === null) throw new Error('System templates cannot be deleted')

  await requireWorkspaceOwner(template.workspaceId)

  // NOTE: the schema has no `deleted_at` column on strategy_templates, so this
  // is a permanent delete (matching the prior no-op soft delete).
  await prisma.strategyTemplate.delete({ where: { id: templateId } })

  revalidatePath('/strategy/templates')
}

export async function toggleFavoriteTemplate(templateId: string) {
  const { user } = await requireUser()

  const template = await prisma.strategyTemplate.findUnique({
    where: { id: templateId },
    select: { workspaceId: true, isFavorite: true },
  })

  if (!template) throw new Error('Template not found')
  if (template.workspaceId) await requireWorkspaceOwner(template.workspaceId)

  await prisma.strategyTemplate.update({
    where: { id: templateId },
    data: { isFavorite: !template.isFavorite, updatedAt: new Date() },
  })

  revalidatePath('/strategy/templates')
}

export async function exportTemplate(templateId: string) {
  const { user } = await requireUser()

  const template = await prisma.strategyTemplate.findUnique({ where: { id: templateId } })
  if (!template) throw new Error('Template not found')
  if (template.workspaceId) await requireWorkspaceOwner(template.workspaceId)

  return {
    name: template.name,
    category: template.category,
    emoji: template.emoji,
    description: template.description,
    content: template.content as Record<string, unknown> | null,
    metadata: (template.metadata as Record<string, unknown>) ?? {},
  }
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
  await requireWorkspaceOwner(workspaceId)
  return createTemplate(workspaceId, payload)
}
