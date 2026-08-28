'use server'

import { revalidatePath } from 'next/cache'
import { requireUser } from '@/lib/actions/auth'
import { prisma } from '@/lib/prisma'
import { mapStrategy as toStrategy, mapStrategyShare as toStrategyShare, mapStrategyVersion as toStrategyVersion } from '@/lib/mappers'
import type { Strategy, StrategyShare, StrategyVersion } from '@/types'

function generatePublicId(): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789'
  let id = ''
  for (let i = 0; i < 10; i++) {
    id += chars[Math.floor(Math.random() * chars.length)]
  }
  return id
}

async function assertOwned(strategyId: string): Promise<string> {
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
  return strategy.workspaceId
}

export async function createStrategyShare(strategyId: string): Promise<StrategyShare> {
  await assertOwned(strategyId)
  const { user } = await requireUser()

  const existing = await prisma.strategyShare.findFirst({
    where: { strategyId, revokedAt: null },
  })
  if (existing) return toStrategyShare(existing)

  let publicId = generatePublicId()
  for (let attempt = 0; attempt < 5; attempt++) {
    const clash = await prisma.strategyShare.findFirst({ where: { publicId } })
    if (!clash) break
    publicId = generatePublicId()
  }

  const data = await prisma.strategyShare.create({
    data: { strategyId, publicId, createdBy: user.id },
  })
  revalidatePath('/strategy')
  return toStrategyShare(data)
}

export async function revokeStrategyShare(shareId: string) {
  const { user } = await requireUser()

  const share = await prisma.strategyShare.findUnique({
    where: { id: shareId },
    select: { strategyId: true },
  })
  if (!share) throw new Error('Share not found')
  await assertOwned(share.strategyId)

  await prisma.strategyShare.update({
    where: { id: shareId },
    data: { revokedAt: new Date() },
  })
  revalidatePath('/strategy')
}

export async function getStrategyShare(strategyId: string): Promise<StrategyShare | null> {
  await assertOwned(strategyId)
  const { user } = await requireUser()

  const share = await prisma.strategyShare.findFirst({
    where: { strategyId, revokedAt: null },
  })
  return share ? toStrategyShare(share) : null
}

export interface PublicStrategyData {
  strategy: Strategy
  versionCount: number
  workspace: {
    name: string
    logo_url: string | null
    brand_name: string | null
  }
  authorEmail: string | null
}

export async function getPublicStrategy(publicId: string): Promise<PublicStrategyData | null> {
  const share = await prisma.strategyShare.findFirst({ where: { publicId } })
  if (!share || share.revokedAt) return null

  const strategy = await prisma.strategy.findUnique({ where: { id: share.strategyId } })
  if (!strategy) return null

  const workspace = await prisma.workspace.findUnique({
    where: { id: strategy.workspaceId },
    select: { name: true, logoUrl: true },
  })

  const versionCount = await prisma.strategyVersion.count({
    where: { strategyId: strategy.id },
  })

  return {
    strategy: toStrategy(strategy),
    versionCount,
    workspace: {
      name: workspace?.name ?? 'Strategy',
      logo_url: workspace?.logoUrl ?? null,
      brand_name: null,
    },
    authorEmail: strategy.createdByName || null,
  }
}

export async function getPublicStrategyVersions(strategyId: string): Promise<StrategyVersion[]> {
  const versions = await prisma.strategyVersion.findMany({
    where: { strategyId },
    orderBy: { version: 'desc' },
    take: 50,
  })
  return versions.map(toStrategyVersion)
}
