'use server'

import { requireUser } from '@/lib/actions/auth'
import { prisma } from '@/lib/prisma'
import type { Prisma } from '@prisma/client'
import { mapStrategyComment } from '@/lib/mappers'
import type { StrategyComment } from '@/types'

async function assertOwned(strategyId: string) {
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
}

export async function listStrategyComments(strategyId: string): Promise<StrategyComment[]> {
  await requireUser()
  await assertOwned(strategyId)

  const rows = await prisma.strategyComment.findMany({
    where: { strategyId },
    orderBy: { createdAt: 'desc' },
  })

  return rows.map(mapStrategyComment)
}

export async function addStrategyComment(
  strategyId: string,
  input: { text: string; selection?: Record<string, unknown> | null; parent_id?: string | null },
) {
  const { user } = await requireUser()
  await assertOwned(strategyId)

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

export async function resolveStrategyComment(commentId: string, resolved: boolean) {
  await requireUser()

  const comment = await prisma.strategyComment.findUnique({
    where: { id: commentId },
    select: { strategyId: true },
  })

  if (!comment) throw new Error('Comment not found')
  await assertOwned(comment.strategyId)

  await prisma.strategyComment.update({
    where: { id: commentId },
    data: { resolvedAt: resolved ? new Date() : null },
  })
}

export async function deleteStrategyComment(commentId: string) {
  await requireUser()

  const comment = await prisma.strategyComment.findUnique({
    where: { id: commentId },
    select: { strategyId: true },
  })

  if (!comment) throw new Error('Comment not found')
  await assertOwned(comment.strategyId)

  await prisma.strategyComment.delete({ where: { id: commentId } })
}
