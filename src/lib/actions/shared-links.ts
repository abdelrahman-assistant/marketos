'use server'

import crypto from 'crypto'
import { cache } from 'react'
import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'
import { requireUser, requireWorkspaceOwner, requireWorkspaceAccess } from '@/lib/actions/auth'
import { mapSharedLink, mapContent } from '@/lib/mappers'
import type { SharedLink, Content } from '@/types'

export async function getShareLink(workspaceId: string): Promise<SharedLink | null> {
  await requireWorkspaceAccess(workspaceId)
  await requireUser()

  const link = await prisma.sharedLink.findFirst({ where: { workspaceId } })
  return link ? mapSharedLink(link) : null
}

export async function createShareLink(workspaceId: string): Promise<SharedLink> {
  await requireWorkspaceOwner(workspaceId)
  await requireUser()

  const link = await prisma.sharedLink.create({
    data: { workspaceId, slug: crypto.randomUUID(), isActive: true },
  })
  revalidatePath('/calendar')
  return mapSharedLink(link)
}

export async function toggleShareLink(id: string, isActive: boolean): Promise<void> {
  await requireUser()

  const link = await prisma.sharedLink.findUnique({
    where: { id },
    select: { workspaceId: true },
  })
  if (!link) throw new Error('Share link not found')
  await requireWorkspaceOwner(link.workspaceId)

  await prisma.sharedLink.update({ where: { id }, data: { isActive } })
  revalidatePath('/calendar')
}

export const getShareLinkBySlug = cache(async (slug: string) => {
  const link = await prisma.sharedLink.findFirst({
    where: { slug, isActive: true },
    include: { workspace: { select: { name: true } } },
  })
  if (!link) return null
  return {
    ...mapSharedLink(link),
    workspaces: { name: link.workspace.name },
  }
})

export const getPublicWorkspaceBrand = cache(async (workspaceId: string) => {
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
})

export async function getPublicContent(workspaceId: string, start: string, end: string): Promise<Content[]> {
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
