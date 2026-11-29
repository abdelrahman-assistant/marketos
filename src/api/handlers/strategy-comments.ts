
import { prisma } from '@/lib/prisma'
import type { Prisma } from '@prisma/client'
import { mapStrategyComment } from '@/lib/mappers'
import type { StrategyComment } from '@/types'


import type { ApiCtx } from '../context'
import { requireUserCtx } from '../guards'
import type { Handler } from '../rpc'
async function assertOwned(ctx: ApiCtx | null, strategyId: string) {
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
}

export async function listStrategyComments(ctx: ApiCtx | null, strategyId: string): Promise<StrategyComment[]> {
  requireUserCtx(ctx)
  await assertOwned(ctx, strategyId)

  const rows = await prisma.strategyComment.findMany({
    where: { strategyId },
    orderBy: { createdAt: 'desc' },
  })

  return rows.map(mapStrategyComment)
}

export async function addStrategyComment(ctx: ApiCtx | null, 
  strategyId: string,
  input: { text: string; selection?: Record<string, unknown> | null; parent_id?: string | null },
) {
  const { user } = requireUserCtx(ctx)
  await assertOwned(ctx, strategyId)

  const created = await prisma.strategyComment.create({
    data: {
      strategyId,
      userId: user.id,
      text: input.text,
      selection: input.selection ?? null,
      parentId: input.parent_id ?? null,
    } as unknown as Prisma.StrategyCommentCreateInput,
  })

  return mapStrategyComment(created)
}

export async function resolveStrategyComment(ctx: ApiCtx | null, commentId: string, resolved: boolean) {
  requireUserCtx(ctx)

  const comment = await prisma.strategyComment.findUnique({
    where: { id: commentId },
    select: { strategyId: true },
  })

  if (!comment) throw new Error('Comment not found')
  await assertOwned(ctx, comment.strategyId)

  await prisma.strategyComment.update({
    where: { id: commentId },
    data: { resolvedAt: resolved ? new Date() : null },
  })
}

export async function deleteStrategyComment(ctx: ApiCtx | null, commentId: string) {
  requireUserCtx(ctx)

  const comment = await prisma.strategyComment.findUnique({
    where: { id: commentId },
    select: { strategyId: true },
  })

  if (!comment) throw new Error('Comment not found')
  await assertOwned(ctx, comment.strategyId)

  await prisma.strategyComment.delete({ where: { id: commentId } })
}

export const strategyCommentsHandlers: Record<string, Handler> = {
  listStrategyComments: listStrategyComments as unknown as Handler,
  addStrategyComment: addStrategyComment as unknown as Handler,
  resolveStrategyComment: resolveStrategyComment as unknown as Handler,
  deleteStrategyComment: deleteStrategyComment as unknown as Handler,
}
