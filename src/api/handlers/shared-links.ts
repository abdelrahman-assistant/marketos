
import crypto from 'crypto'

import { prisma } from '@/lib/prisma'
import { mapSharedLink, mapContent } from '@/lib/mappers'
import type { SharedLink, Content } from '@/types'


import type { ApiCtx } from '../context'
import { requireUserCtx, requireWorkspaceAccessCtx, requireWorkspaceOwnerCtx } from '../guards'
import type { Handler } from '../rpc'
export async function getShareLink(ctx: ApiCtx | null, workspaceId: string): Promise<SharedLink | null> {
  await requireWorkspaceAccessCtx(ctx, workspaceId)
  requireUserCtx(ctx)

  const link = await prisma.sharedLink.findFirst({ where: { workspaceId } })
  return link ? mapSharedLink(link) : null
}

export async function createShareLink(ctx: ApiCtx | null, workspaceId: string): Promise<SharedLink> {
  await requireWorkspaceOwnerCtx(ctx, workspaceId)
  requireUserCtx(ctx)

  const link = await prisma.sharedLink.create({
    data: { workspaceId, slug: crypto.randomUUID(), isActive: true },
  })
  return mapSharedLink(link)
}

export async function toggleShareLink(ctx: ApiCtx | null, id: string, isActive: boolean): Promise<void> {
  requireUserCtx(ctx)

  const link = await prisma.sharedLink.findUnique({
    where: { id },
    select: { workspaceId: true },
  })
  if (!link) throw new Error('Share link not found')
  await requireWorkspaceOwnerCtx(ctx, link.workspaceId)

  await prisma.sharedLink.update({ where: { id }, data: { isActive } })
}

export async function getShareLinkBySlug(slug: string) {
  const link = await prisma.sharedLink.findFirst({
    where: { slug, isActive: true },
    include: { workspace: { select: { name: true } } },
  })
  if (!link) return null
  return {
    ...mapSharedLink(link),
    workspaces: { name: link.workspace.name },
  }
}

/** Resolve a workspace from an active share-link slug. The only public key. */
async function workspaceForActiveSlug(slug: string): Promise<string | null> {
  const clean = String(slug ?? '').trim()
  if (!clean) return null
  const link = await prisma.sharedLink.findFirst({
    where: { slug: clean, isActive: true },
    select: { workspaceId: true },
  })
  return link?.workspaceId ?? null
}

export async function getPublicWorkspaceBrand(slug: string) {
  const workspaceId = await workspaceForActiveSlug(slug)
  if (!workspaceId) return null
  const strategy = await prisma.strategy.findFirst({
    where: { workspaceId },
    select: { brandName: true, logoUrl: true, industry: true },
  })
  if (!strategy) return null
  return {
    brand_name: strategy.brandName,
    logo_url: strategy.logoUrl,
    industry: strategy.industry,
  }
}

export async function getPublicContent(slug: string, start: string, end: string): Promise<Content[]> {
  const workspaceId = await workspaceForActiveSlug(slug)
  if (!workspaceId) return []
  const items = await prisma.content.findMany({
    where: {
      workspaceId,
      deletedAt: null,
      plannedAt: { gte: new Date(start), lt: new Date(end) },
    },
    orderBy: { plannedAt: 'asc' },
  })
  return items.map(mapContent)
}

export const sharedLinksHandlers: Record<string, Handler> = {
  getShareLink: getShareLink as unknown as Handler,
  createShareLink: createShareLink as unknown as Handler,
  toggleShareLink: toggleShareLink as unknown as Handler,
  getShareLinkBySlug: ((_ctx: ApiCtx | null, ...a: unknown[]) => ((getShareLinkBySlug) as unknown as (...x: unknown[]) => Promise<unknown>)(...a)) as Handler,
  getPublicWorkspaceBrand: ((_ctx: ApiCtx | null, ...a: unknown[]) => ((getPublicWorkspaceBrand) as unknown as (...x: unknown[]) => Promise<unknown>)(...a)) as Handler,
  getPublicContent: ((_ctx: ApiCtx | null, ...a: unknown[]) => ((getPublicContent) as unknown as (...x: unknown[]) => Promise<unknown>)(...a)) as Handler,
}
