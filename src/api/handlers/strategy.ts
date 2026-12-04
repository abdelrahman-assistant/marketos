
import { prisma } from '@/lib/prisma'
import type { Prisma } from '@prisma/client'
import { mapStrategy, mapStrategyVersion } from '@/lib/mappers'
import type { Strategy, StrategyVersion } from '@/types'

const STRATEGY_FIELD_MAP: Record<string, string> = {
  workspace_id: 'workspaceId',
  title: 'title',
  brand_name: 'brandName',
  industry: 'industry',
  description: 'description',
  website: 'website',
  logo_url: 'logoUrl',
  goals: 'goals',
  audience: 'audience',
  brand_voice: 'brandVoice',
  content_pillars: 'contentPillars',
  content: 'content',
  status: 'status',
  tags: 'tags',
  emoji: 'emoji',
  cover_url: 'coverUrl',
  is_complete: 'isComplete',
  created_by: 'createdBy',
  created_by_name: 'createdByName',
  published_at: 'publishedAt',
  archived_at: 'archivedAt',
  campaign: 'campaign',
  objective: 'objective',
  target_audience: 'targetAudience',
  primary_persona: 'primaryPersona',
  pain_points: 'painPoints',
  goals_text: 'goalsText',
  kpis: 'kpis',
  duration: 'duration',
  competitors: 'competitors',
  channels: 'channels',
  publishing_frequency: 'publishingFrequency',
  tone_of_voice: 'toneOfVoice',
  brand_personality: 'brandPersonality',
  writing_style: 'writingStyle',
  cta_style: 'ctaStyle',
  language: 'language',
  collaborators: 'collaborators',
}

function convertStrategyInput(input: Record<string, unknown>) {
  const out: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(input)) {
    const camel = STRATEGY_FIELD_MAP[key]
    if (camel && !(key === 'workspace_id' || key === 'created_by' || key === 'created_by_name')) {
      out[camel] = value
    }
  }
  return out
}


import type { ApiCtx } from '../context'
import { requireUserCtx, requireWorkspaceAccessCtx, requireWorkspaceOwnerCtx } from '../guards'
import type { Handler } from '../rpc'
export async function listStrategies(ctx: ApiCtx | null, workspaceId: string): Promise<Strategy[]> {
  await requireWorkspaceAccessCtx(ctx, workspaceId)
  requireUserCtx(ctx)

  const rows = await prisma.strategy.findMany({ take: 500,
    where: { workspaceId },
    orderBy: { updatedAt: 'desc' },
  })

  return rows.map(mapStrategy)
}

export async function getStrategy(ctx: ApiCtx | null, workspaceId: string) {
  await requireWorkspaceAccessCtx(ctx, workspaceId)
  requireUserCtx(ctx)

  const strategy = await prisma.strategy.findFirst({
    where: { workspaceId },
    orderBy: { updatedAt: 'desc' },
  })

  return strategy ? mapStrategy(strategy) : null
}

export async function getStrategyById(ctx: ApiCtx | null, id: string) {
  requireUserCtx(ctx)

  const strategy = await prisma.strategy.findUnique({
    where: { id },
  })

  if (!strategy) throw new Error('Strategy not found')

  await requireWorkspaceAccessCtx(ctx, strategy.workspaceId)
  return mapStrategy(strategy)
}

export async function deleteStrategy(ctx: ApiCtx | null, id: string) {
  requireUserCtx(ctx)

  const strategy = await prisma.strategy.findUnique({
    where: { id },
    select: { workspaceId: true },
  })

  if (!strategy) throw new Error('Strategy not found')
  await requireWorkspaceOwnerCtx(ctx, strategy.workspaceId)

  await prisma.strategy.delete({
    where: { id },
  })
}

export async function createStrategy(ctx: ApiCtx | null, 
  workspaceId: string,
  data: Partial<Strategy>,
) {
  await requireWorkspaceOwnerCtx(ctx, workspaceId)
  const { user } = requireUserCtx(ctx)

  const displayName =
    user.displayName ||
    user.email?.split('@')[0] ||
    'Owner'

  const convertedData = convertStrategyInput(data as Record<string, unknown>)
  
  const created = await prisma.strategy.create({
    data: {
      workspaceId,
      createdBy: user.id,
      createdByName: displayName,
      title: convertedData.title as string || 'Untitled strategy',
      brandName: convertedData.brandName as string || '',
      industry: convertedData.industry as string || '',
      description: convertedData.description as string || '',
      website: convertedData.website as string || '',
      logoUrl: convertedData.logoUrl as string | null || null,
      goals: convertedData.goals || [],
      audience: convertedData.audience || [],
      brandVoice: convertedData.brandVoice || [],
      contentPillars: convertedData.contentPillars || [],
      content: convertedData.content || null,
      status: convertedData.status as string || 'draft',
      tags: Array.isArray(convertedData.tags) ? convertedData.tags : [],
      emoji: convertedData.emoji as string || '📄',
      coverUrl: convertedData.coverUrl as string | null || null,
      isComplete: typeof convertedData.isComplete === 'boolean' ? convertedData.isComplete : false,
      campaign: convertedData.campaign as string || '',
      objective: convertedData.objective as string || '',
      targetAudience: convertedData.targetAudience as string || '',
      primaryPersona: convertedData.primaryPersona as string || '',
      painPoints: convertedData.painPoints as string || '',
      goalsText: convertedData.goalsText as string || '',
      kpis: convertedData.kpis as string || '',
      duration: convertedData.duration as string || '',
      competitors: Array.isArray(convertedData.competitors) ? convertedData.competitors : [],
      channels: Array.isArray(convertedData.channels) ? convertedData.channels : [],
      publishingFrequency: convertedData.publishingFrequency as string || '',
      toneOfVoice: convertedData.toneOfVoice as string || '',
      brandPersonality: convertedData.brandPersonality as string || '',
      writingStyle: convertedData.writingStyle as string || '',
      ctaStyle: convertedData.ctaStyle as string || '',
      language: convertedData.language as string || '',
      collaborators: Array.isArray(convertedData.collaborators) ? convertedData.collaborators : [],
      ...convertedData,
    } as unknown as Prisma.StrategyCreateInput,
  })
  return mapStrategy(created)
}

export async function updateStrategy(ctx: ApiCtx | null, id: string, updates: Partial<Strategy>) {
  requireUserCtx(ctx)

  const strategy = await prisma.strategy.findUnique({
    where: { id },
    select: { workspaceId: true },
  })

  if (!strategy) throw new Error('Strategy not found')
  await requireWorkspaceOwnerCtx(ctx, strategy.workspaceId)

  await prisma.strategy.update({
    where: { id },
    data: {
      ...convertStrategyInput(updates as Record<string, unknown>),
      updatedAt: new Date(),
    } as Prisma.StrategyUpdateInput,
  })
}

export async function markStrategyComplete(ctx: ApiCtx | null, id: string) {
  requireUserCtx(ctx)

  const strategy = await prisma.strategy.findUnique({
    where: { id },
    select: { workspaceId: true },
  })

  if (!strategy) throw new Error('Strategy not found')
  await requireWorkspaceOwnerCtx(ctx, strategy.workspaceId)

  await prisma.strategy.update({
    where: { id },
    data: { isComplete: true, updatedAt: new Date() },
  })
}

export async function snapshotVersion(ctx: ApiCtx | null, strategyId: string, status?: string) {
  const { user } = requireUserCtx(ctx)

  const strategy = await prisma.strategy.findUnique({
    where: { id: strategyId },
    select: { title: true, content: true, status: true },
  })

  if (!strategy) throw new Error('Strategy not found')

  const versions = await prisma.strategyVersion.findMany({
    where: { strategyId },
    orderBy: { version: 'desc' },
    take: 1,
  })

  const nextVersion = (versions[0]?.version ?? 0) + 1

  await prisma.strategyVersion.create({
    data: {
      strategyId,
      version: nextVersion,
      title: strategy.title,
      content: strategy.content as Prisma.InputJsonValue,
      status: status ?? strategy.status ?? 'draft',
      createdBy: user.id,
    },
  })
}

export async function snapshotStrategyVersion(ctx: ApiCtx | null, strategyId: string) {
  await snapshotVersion(ctx, strategyId)
}

export type StrategyMetadataFields = Partial<Pick<
  Strategy,
  | 'campaign' | 'objective' | 'target_audience' | 'primary_persona'
  | 'pain_points' | 'goals_text' | 'kpis' | 'duration'
  | 'competitors' | 'channels' | 'publishing_frequency' | 'tone_of_voice'
  | 'brand_personality' | 'writing_style' | 'cta_style' | 'language'
  | 'tags' | 'brand_name' | 'logo_url' | 'industry'
  | 'collaborators' | 'status'
>>

export async function updateStrategyMetadata(ctx: ApiCtx | null, id: string, updates: StrategyMetadataFields) {
  requireUserCtx(ctx)

  const strategy = await prisma.strategy.findUnique({
    where: { id },
    select: { workspaceId: true },
  })

  if (!strategy) throw new Error('Strategy not found')
  await requireWorkspaceOwnerCtx(ctx, strategy.workspaceId)

  await prisma.strategy.update({
    where: { id },
    data: {
      ...convertStrategyInput(updates as Record<string, unknown>),
      updatedAt: new Date(),
    } as Prisma.StrategyUpdateInput,
  })
}

export async function updateStrategyContent(ctx: ApiCtx | null, 
  id: string,
  updates: { title?: string; content?: Record<string, unknown> | null; emoji?: string; tags?: string[] },
) {
  requireUserCtx(ctx)

  const strategy = await prisma.strategy.findUnique({
    where: { id },
    select: { workspaceId: true },
  })

  if (!strategy) throw new Error('Strategy not found')
  await requireWorkspaceOwnerCtx(ctx, strategy.workspaceId)

  await prisma.strategy.update({
    where: { id },
    data: {
      ...convertStrategyInput(updates as Record<string, unknown>),
      updatedAt: new Date(),
    } as Prisma.StrategyUpdateInput,
  })
}

export async function saveStrategyDraft(ctx: ApiCtx | null, id: string) {
  requireUserCtx(ctx)

  const strategy = await prisma.strategy.findUnique({
    where: { id },
    select: { workspaceId: true, status: true },
  })

  if (!strategy) throw new Error('Strategy not found')
  await requireWorkspaceOwnerCtx(ctx, strategy.workspaceId)

  await snapshotVersion(ctx, id, 'draft')
  await prisma.strategy.update({
    where: { id },
    data: { status: 'draft', updatedAt: new Date() },
  })
}

export async function archiveStrategy(ctx: ApiCtx | null, id: string) {
  requireUserCtx(ctx)

  const strategy = await prisma.strategy.findUnique({
    where: { id },
    select: { workspaceId: true },
  })

  if (!strategy) throw new Error('Strategy not found')
  await requireWorkspaceOwnerCtx(ctx, strategy.workspaceId)

  await prisma.strategy.update({
    where: { id },
    data: { status: 'archived', archivedAt: new Date(), updatedAt: new Date() },
  })
}

export async function restoreStrategy(ctx: ApiCtx | null, id: string) {
  requireUserCtx(ctx)

  const strategy = await prisma.strategy.findUnique({
    where: { id },
    select: { workspaceId: true },
  })

  if (!strategy) throw new Error('Strategy not found')
  await requireWorkspaceOwnerCtx(ctx, strategy.workspaceId)

  await prisma.strategy.update({
    where: { id },
    data: { status: 'draft', archivedAt: null, updatedAt: new Date() },
  })
}

export async function listStrategyVersions(ctx: ApiCtx | null, id: string): Promise<StrategyVersion[]> {
  requireUserCtx(ctx)

  const strategy = await prisma.strategy.findUnique({
    where: { id },
    select: { workspaceId: true },
  })

  if (!strategy) throw new Error('Strategy not found')

  await requireWorkspaceAccessCtx(ctx, strategy.workspaceId)

  const rows = await prisma.strategyVersion.findMany({
    where: { strategyId: id },
    orderBy: { version: 'desc' },
  })

  return rows.map(mapStrategyVersion)
}

export async function restoreStrategyVersion(ctx: ApiCtx | null, strategyId: string, versionId: string) {
  const { user } = requireUserCtx(ctx)

  const strategy = await prisma.strategy.findUnique({
    where: { id: strategyId },
    select: { workspaceId: true },
  })

  if (!strategy) throw new Error('Strategy not found')

  const workspace = await prisma.workspace.findUnique({
    where: { id: strategy.workspaceId },
    select: { ownerId: true },
  })

  if (!workspace || workspace.ownerId !== user.id) throw new Error('Forbidden')

  const version = await prisma.strategyVersion.findUnique({
    where: { id: versionId },
  })

  if (!version || version.strategyId !== strategyId) throw new Error('Version not found')

  await snapshotVersion(ctx, strategyId)

  await prisma.strategy.update({
    where: { id: strategyId },
    data: {
      title: version.title,
      content: version.content as Prisma.InputJsonValue,
      updatedAt: new Date(),
    },
  })
}

export const strategyHandlers: Record<string, Handler> = {
  listStrategies: listStrategies as unknown as Handler,
  getStrategy: getStrategy as unknown as Handler,
  getStrategyById: getStrategyById as unknown as Handler,
  deleteStrategy: deleteStrategy as unknown as Handler,
  createStrategy: createStrategy as unknown as Handler,
  updateStrategy: updateStrategy as unknown as Handler,
  markStrategyComplete: markStrategyComplete as unknown as Handler,
  snapshotStrategyVersion: snapshotStrategyVersion as unknown as Handler,
  updateStrategyMetadata: updateStrategyMetadata as unknown as Handler,
  updateStrategyContent: updateStrategyContent as unknown as Handler,
  saveStrategyDraft: saveStrategyDraft as unknown as Handler,
  archiveStrategy: archiveStrategy as unknown as Handler,
  restoreStrategy: restoreStrategy as unknown as Handler,
  listStrategyVersions: listStrategyVersions as unknown as Handler,
  restoreStrategyVersion: restoreStrategyVersion as unknown as Handler,
}
