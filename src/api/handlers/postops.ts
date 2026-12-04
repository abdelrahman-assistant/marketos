import { prisma } from '@/lib/prisma'
import type { ApiCtx } from '../context'
import { assertWorkspaceWritable, requireUserCtx, requireWorkspaceAccessCtx } from '../guards'
import type { Handler } from '../rpc'

/** What "take it down" can do for a published post: which channel, and whether the platform allows it. */
export async function getUnpublishInfo(ctx: ApiCtx | null, workspaceId: string, contentId: string) {
  requireUserCtx(ctx)
  await requireWorkspaceAccessCtx(ctx, workspaceId, 'any')
  const up = await import('@/lib/publishing/uploadpost')
  const job = await prisma.publishJob.findFirst({
    where: { workspaceId: String(workspaceId), contentId: String(contentId), accountId: { in: await (await import('@/lib/publishing/up-jobs')).uploadPostAccountIds(String(workspaceId)) }, status: 'published' },
    orderBy: { publishedAt: 'desc' },
    select: { id: true },
  })
  if (!job) return { available: false as const, reason: 'not_via_provider' as const }
  const content = await prisma.content.findFirst({ where: { id: String(contentId), workspaceId: String(workspaceId) }, select: { platform: true } })
  const platform = up.platformFromNetwork(content?.platform || '')
  if (!platform) return { available: false as const, reason: 'unknown' as const }
  const supported = (up.UNPUBLISH_PLATFORMS as readonly string[]).includes(platform)
  return { available: supported, reason: supported ? null : ('unsupported' as const), platform }
}

export async function unpublishContent(ctx: ApiCtx | null, workspaceId: string, contentId: string) {
  const userId = requireUserCtx(ctx).user.id
  const { permissions } = await requireWorkspaceAccessCtx(ctx, workspaceId, 'any')
  if (!permissions.includes('publish')) throw new Error('Forbidden')
  await assertWorkspaceWritable(ctx, workspaceId)
  const ws = String(workspaceId)
  const up = await import('@/lib/publishing/uploadpost')
  const { cfgFor, platformPostId } = await import('./inbox')
  const content = await prisma.content.findFirst({ where: { id: String(contentId), workspaceId: ws, deletedAt: null }, select: { id: true, platform: true } })
  if (!content) throw new Error('Post not found')
  const platform = up.platformFromNetwork(content.platform || '')
  if (!platform) throw new Error('This channel cannot be removed from here')
  if (!(up.UNPUBLISH_PLATFORMS as readonly string[]).includes(platform)) {
    throw new Error(`${platform[0].toUpperCase()}${platform.slice(1)} does not let apps delete a published post. Delete it in the app itself.`)
  }
  const job = await prisma.publishJob.findFirst({
    where: { workspaceId: ws, contentId: content.id, accountId: { in: await (await import('@/lib/publishing/up-jobs')).uploadPostAccountIds(ws) }, status: 'published', externalId: { not: null } },
    orderBy: { publishedAt: 'desc' },
  })
  if (!job) throw new Error('This post was not published through the connected provider')
  const c = await cfgFor(ws)
  if (!c) throw new Error('Not available right now')
  const pid = await platformPostId(c, job.id, String(job.externalId), platform)
  if (!pid) throw new Error('Could not find this post on the platform. It may already be gone.')
  await up.unpublishPost(c.cfg, platform, pid)
  await prisma.publishJob.update({ where: { id: job.id }, data: { status: 'unpublished', error: null } })
  // Back to a draft: the team can edit and schedule it again, nothing is lost.
  await prisma.content.updateMany({ where: { id: content.id, workspaceId: ws }, data: { status: 'draft', publishedAt: null } })
  console.warn('[publishing] unpublished', JSON.stringify({ workspace: ws, content: content.id, platform, by: userId }))
  return { ok: true }
}

export const postopsHandlers: Record<string, Handler> = {
  getUnpublishInfo: getUnpublishInfo as unknown as Handler,
  unpublishContent: unpublishContent as unknown as Handler,
}
