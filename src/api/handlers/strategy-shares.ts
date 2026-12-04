import { randomBytes } from 'crypto'
import { prisma } from '@/lib/prisma'
import { mapStrategy as toStrategy, mapStrategyShare as toStrategyShare, mapStrategyVersion as toStrategyVersion } from '@/lib/mappers'
import type { Strategy, StrategyShare, StrategyVersion } from '@/types'

function generatePublicId(): string {
  // 128-bit random, URL-safe (unguessable)
  return randomBytes(16).toString('base64url')
}


import type { ApiCtx } from '../context'
import { requireUserCtx } from '../guards'
import type { Handler } from '../rpc'
async function assertOwned(ctx: ApiCtx | null, strategyId: string): Promise<string> {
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
  return strategy.workspaceId
}

export async function createStrategyShare(ctx: ApiCtx | null, strategyId: string): Promise<StrategyShare> {
  await assertOwned(ctx, strategyId)
  const { user } = requireUserCtx(ctx)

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
  return toStrategyShare(data)
}

export async function revokeStrategyShare(ctx: ApiCtx | null, shareId: string) {
  requireUserCtx(ctx)

  const share = await prisma.strategyShare.findUnique({
    where: { id: shareId },
    select: { strategyId: true },
  })
  if (!share) throw new Error('Share not found')
  await assertOwned(ctx, share.strategyId)

  await prisma.strategyShare.update({
    where: { id: shareId },
    data: { revokedAt: new Date() },
  })
}

export async function getStrategyShare(ctx: ApiCtx | null, strategyId: string): Promise<StrategyShare | null> {
  await assertOwned(ctx, strategyId)
  requireUserCtx(ctx)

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

export async function getPublicStrategyVersions(publicId: string): Promise<StrategyVersion[]> {
  const share = await prisma.strategyShare.findFirst({ where: { publicId: String(publicId ?? '') } })
  if (!share || share.revokedAt) return []
  const strategyId = share.strategyId
  const versions = await prisma.strategyVersion.findMany({
    where: { strategyId },
    orderBy: { version: 'desc' },
    take: 50,
  })
  return versions.map(toStrategyVersion)
}

export const strategySharesHandlers: Record<string, Handler> = {
  createStrategyShare: createStrategyShare as unknown as Handler,
  revokeStrategyShare: revokeStrategyShare as unknown as Handler,
  getStrategyShare: getStrategyShare as unknown as Handler,
  getPublicStrategy: ((_ctx: ApiCtx | null, ...a: unknown[]) => ((getPublicStrategy) as unknown as (...x: unknown[]) => Promise<unknown>)(...a)) as Handler,
  getPublicStrategyVersions: ((_ctx: ApiCtx | null, ...a: unknown[]) => ((getPublicStrategyVersions) as unknown as (...x: unknown[]) => Promise<unknown>)(...a)) as Handler,
}
