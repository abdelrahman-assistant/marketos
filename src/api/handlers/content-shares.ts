
import { prisma } from '@/lib/prisma'
import { mapContent as toContent, mapContentShare as toContentShare } from '@/lib/mappers'
import type { Content, ContentShare } from '@/types'

function generatePublicId(): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789'
  let id = ''
  for (let i = 0; i < 10; i++) {
    id += chars[Math.floor(Math.random() * chars.length)]
  }
  return id
}


import type { ApiCtx } from '../context'
import { requireUserCtx } from '../guards'
import type { Handler } from '../rpc'
async function assertOwned(ctx: ApiCtx | null, contentId: string): Promise<string> {
  const { user } = requireUserCtx(ctx)

  const content = await prisma.content.findUnique({
    where: { id: contentId },
    select: { workspaceId: true },
  })
  if (!content) throw new Error('Content not found')

  const workspace = await prisma.workspace.findUnique({
    where: { id: content.workspaceId },
    select: { ownerId: true },
  })
  if (!workspace || workspace.ownerId !== user.id) throw new Error('Forbidden')
  return content.workspaceId
}

export async function createContentShare(ctx: ApiCtx | null, contentId: string): Promise<ContentShare> {
  await assertOwned(ctx, contentId)
  const { user } = requireUserCtx(ctx)

  const existing = await prisma.contentShare.findFirst({
    where: { contentId, revokedAt: null },
  })
  if (existing) return toContentShare(existing)

  let publicId = generatePublicId()
  for (let attempt = 0; attempt < 5; attempt++) {
    const clash = await prisma.contentShare.findFirst({ where: { publicId } })
    if (!clash) break
    publicId = generatePublicId()
  }

  const data = await prisma.contentShare.create({
    data: { contentId, publicId, createdBy: user.id },
  })
  return toContentShare(data)
}

export async function revokeContentShare(ctx: ApiCtx | null, shareId: string) {
  requireUserCtx(ctx)

  const share = await prisma.contentShare.findUnique({
    where: { id: shareId },
    select: { contentId: true },
  })
  if (!share) throw new Error('Share not found')
  await assertOwned(ctx, share.contentId)

  await prisma.contentShare.update({
    where: { id: shareId },
    data: { revokedAt: new Date() },
  })
}

export async function getContentShare(ctx: ApiCtx | null, contentId: string): Promise<ContentShare | null> {
  await assertOwned(ctx, contentId)
  requireUserCtx(ctx)

  const share = await prisma.contentShare.findFirst({
    where: { contentId, revokedAt: null },
  })
  return share ? toContentShare(share) : null
}

export interface PublicContentShareData {
  content: Content
  workspace: {
    name: string
    logo_url: string | null
    brand_name: string | null
  }
}

export async function getPublicContentShare(publicId: string): Promise<PublicContentShareData | null> {
  const share = await prisma.contentShare.findFirst({ where: { publicId } })
  if (!share || share.revokedAt) return null

  const content = await prisma.content.findFirst({
    where: { id: share.contentId, deletedAt: null },
  })
  if (!content) return null

  const workspace = await prisma.workspace.findUnique({
    where: { id: content.workspaceId },
    select: { name: true, logoUrl: true },
  })

  return {
    content: toContent(content),
    workspace: {
      name: workspace?.name ?? 'Workspace',
      logo_url: workspace?.logoUrl ?? null,
      brand_name: null,
    },
  }
}

export const contentSharesHandlers: Record<string, Handler> = {
  createContentShare: createContentShare as unknown as Handler,
  revokeContentShare: revokeContentShare as unknown as Handler,
  getContentShare: getContentShare as unknown as Handler,
  getPublicContentShare: ((_ctx: ApiCtx | null, ...a: unknown[]) => ((getPublicContentShare) as unknown as (...x: unknown[]) => Promise<unknown>)(...a)) as Handler,
}
