'use server'

import { revalidatePath } from 'next/cache'
import { requireUser, requireWorkspaceOwner, requireWorkspaceAccess } from '@/lib/actions/auth'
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

export async function listStrategies(workspaceId: string): Promise<Strategy[]> {
  await requireWorkspaceAccess(workspaceId)
  await requireUser()

  const rows = await prisma.strategy.findMany({
    where: { workspaceId },
    orderBy: { updatedAt: 'desc' },
  })

  return rows.map(mapStrategy)
}

export async function getStrategy(workspaceId: string) {
  await requireWorkspaceAccess(workspaceId)
  await requireUser()

  const strategy = await prisma.strategy.findFirst({
    where: { workspaceId },
    orderBy: { updatedAt: 'desc' },
  })

  return strategy ? mapStrategy(strategy) : null
}

export async function getStrategyById(id: string) {
  await requireUser()

  const strategy = await prisma.strategy.findUnique({
    where: { id },
  })

  if (!strategy) throw new Error('Strategy not found')

  await requireWorkspaceAccess(strategy.workspaceId)
  return mapStrategy(strategy)
}

export async function deleteStrategy(id: string) {
  await requireUser()

  const strategy = await prisma.strategy.findUnique({
    where: { id },
    select: { workspaceId: true },
  })

  if (!strategy) throw new Error('Strategy not found')
  await requireWorkspaceOwner(strategy.workspaceId)

  await prisma.strategy.delete({
    where: { id },
  })

  revalidatePath('/strategy')
}

export async function createStrategy(
  workspaceId: string,
  data: Partial<Strategy>,
) {
  await requireWorkspaceOwner(workspaceId)
  const { user } = await requireUser()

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

  revalidatePath('/strategy')
  return mapStrategy(created)
}

export async function updateStrategy(id: string, updates: Partial<Strategy>) {
  await requireUser()

  const strategy = await prisma.strategy.findUnique({
    where: { id },
    select: { workspaceId: true },
  })

  if (!strategy) throw new Error('Strategy not found')
  await requireWorkspaceOwner(strategy.workspaceId)

  await prisma.strategy.update({
    where: { id },
    data: {
      ...convertStrategyInput(updates as Record<string, unknown>),
      updatedAt: new Date(),
    } as Prisma.StrategyUpdateInput,
  })

  revalidatePath('/strategy')
}

export async function markStrategyComplete(id: string) {
  await requireUser()

  const strategy = await prisma.strategy.findUnique({
    where: { id },
    select: { workspaceId: true },
  })

  if (!strategy) throw new Error('Strategy not found')
  await requireWorkspaceOwner(strategy.workspaceId)

  await prisma.strategy.update({
    where: { id },
    data: { isComplete: true, updatedAt: new Date() },
  })

  revalidatePath('/strategy')
}

async function snapshotVersion(strategyId: string, status?: string) {
  const { user } = await requireUser()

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

export async function snapshotStrategyVersion(strategyId: string) {
  await snapshotVersion(strategyId)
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

export async function updateStrategyMetadata(id: string, updates: StrategyMetadataFields) {
  await requireUser()

  const strategy = await prisma.strategy.findUnique({
    where: { id },
    select: { workspaceId: true },
  })

  if (!strategy) throw new Error('Strategy not found')
  await requireWorkspaceOwner(strategy.workspaceId)

  await prisma.strategy.update({
    where: { id },
    data: {
      ...convertStrategyInput(updates as Record<string, unknown>),
      updatedAt: new Date(),
    } as Prisma.StrategyUpdateInput,
  })
}

export async function updateStrategyContent(
  id: string,
  updates: { title?: string; content?: Record<string, unknown> | null; emoji?: string; tags?: string[] },
) {
  await requireUser()

  const strategy = await prisma.strategy.findUnique({
    where: { id },
    select: { workspaceId: true },
  })

  if (!strategy) throw new Error('Strategy not found')
  await requireWorkspaceOwner(strategy.workspaceId)

  await prisma.strategy.update({
    where: { id },
    data: {
      ...convertStrategyInput(updates as Record<string, unknown>),
      updatedAt: new Date(),
    } as Prisma.StrategyUpdateInput,
  })
}

export async function saveStrategyDraft(id: string) {
  await requireUser()

  const strategy = await prisma.strategy.findUnique({
    where: { id },
    select: { workspaceId: true, status: true },
  })

  if (!strategy) throw new Error('Strategy not found')
  await requireWorkspaceOwner(strategy.workspaceId)

  await snapshotVersion(id, 'draft')
  await prisma.strategy.update({
    where: { id },
    data: { status: 'draft', updatedAt: new Date() },
  })

  revalidatePath('/strategy')
}

export async function archiveStrategy(id: string) {
  await requireUser()

  const strategy = await prisma.strategy.findUnique({
    where: { id },
    select: { workspaceId: true },
  })

  if (!strategy) throw new Error('Strategy not found')
  await requireWorkspaceOwner(strategy.workspaceId)

  await prisma.strategy.update({
    where: { id },
    data: { status: 'archived', archivedAt: new Date(), updatedAt: new Date() },
  })

  revalidatePath('/strategy')
}

export async function restoreStrategy(id: string) {
  await requireUser()

  const strategy = await prisma.strategy.findUnique({
    where: { id },
    select: { workspaceId: true },
  })

  if (!strategy) throw new Error('Strategy not found')
  await requireWorkspaceOwner(strategy.workspaceId)

  await prisma.strategy.update({
    where: { id },
    data: { status: 'draft', archivedAt: null, updatedAt: new Date() },
  })

  revalidatePath('/strategy')
}

export async function listStrategyVersions(id: string): Promise<StrategyVersion[]> {
  await requireUser()

  const strategy = await prisma.strategy.findUnique({
    where: { id },
    select: { workspaceId: true },
  })

  if (!strategy) throw new Error('Strategy not found')

  await requireWorkspaceAccess(strategy.workspaceId)

  const rows = await prisma.strategyVersion.findMany({
    where: { strategyId: id },
    orderBy: { version: 'desc' },
  })

  return rows.map(mapStrategyVersion)
}

export async function restoreStrategyVersion(strategyId: string, versionId: string) {
  const { user } = await requireUser()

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

  await snapshotVersion(strategyId)

  await prisma.strategy.update({
    where: { id: strategyId },
    data: {
      title: version.title,
      content: version.content as Prisma.InputJsonValue,
      updatedAt: new Date(),
    },
  })

  revalidatePath('/strategy')
}
