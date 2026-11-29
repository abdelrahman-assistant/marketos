import { prisma } from '@/lib/prisma'
import { encryptToken } from '@/lib/crypto'
import { blueskyPublisher } from '@/lib/publishing/bluesky'
import type { ApiCtx } from '../context'
import { requireUserCtx, requireWorkspaceAccessCtx } from '../guards'
import type { Handler } from '../rpc'

const MAX_TEXT = 3000

async function me(ctx: ApiCtx | null, workspaceId: string) {
  await requireWorkspaceAccessCtx(ctx, workspaceId, 'any')
  return requireUserCtx(ctx).user.id
}

export async function getSocialState(ctx: ApiCtx | null, workspaceId: string) {
  const userId = await me(ctx, workspaceId)
  const [accounts, jobs] = await Promise.all([
    prisma.socialAccount.findMany({ where: { userId, workspaceId }, orderBy: { createdAt: 'asc' } }),
    prisma.publishJob.findMany({ where: { workspaceId, createdBy: userId }, orderBy: { createdAt: 'desc' }, take: 20 }),
  ])
  return {
    networks: [{ id: 'bluesky', name: 'Bluesky', available: true }, { id: 'facebook', name: 'Facebook', available: false }, { id: 'instagram', name: 'Instagram', available: false }],
    accounts: accounts.map((a) => ({ id: a.id, network: a.network, handle: a.handle, status: a.status })),
    jobs: jobs.map((j) => ({
      id: j.id, text: j.text, accountId: j.accountId, status: j.status, error: j.error,
      scheduledFor: j.scheduledFor.toISOString(), externalUrl: j.externalUrl,
    })),
  }
}

export async function connectBluesky(ctx: ApiCtx | null, workspaceId: string, handle: string, appPassword: string) {
  const userId = await me(ctx, workspaceId)
  const h = String(handle ?? '').trim().replace(/^@/, '').toLowerCase().slice(0, 253)
  const pw = String(appPassword ?? '').trim().slice(0, 100)
  if (!h || !pw) throw new Error('Handle and app password are required')
  const check = await blueskyPublisher.check({ handle: h, appPassword: pw })
  if (!check.ok) throw new Error(check.error || 'Could not connect')
  const acc = await prisma.socialAccount.upsert({
    where: { userId_workspaceId_network_handle: { userId, workspaceId, network: 'bluesky', handle: h } },
    create: { userId, workspaceId, network: 'bluesky', handle: h, secretEnc: encryptToken(JSON.stringify({ appPassword: pw })) },
    update: { secretEnc: encryptToken(JSON.stringify({ appPassword: pw })), status: 'active' },
  })
  return { id: acc.id }
}

export async function disconnectAccount(ctx: ApiCtx | null, workspaceId: string, accountId: string) {
  const userId = await me(ctx, workspaceId)
  await prisma.socialAccount.deleteMany({ where: { id: String(accountId), userId, workspaceId } })
}

export async function scheduleSocialPost(ctx: ApiCtx | null, workspaceId: string, input: { accountId: string; text: string; scheduledFor: string; mediaUrls?: string[] }) {
  const userId = await me(ctx, workspaceId)
  const text = String(input?.text ?? '').trim()
  if (!text) throw new Error('Post text is required')
  if (text.length > MAX_TEXT) throw new Error('Post text is too long')
  const when = new Date(input?.scheduledFor)
  if (Number.isNaN(when.getTime())) throw new Error('Invalid date')
  const acc = await prisma.socialAccount.findFirst({ where: { id: String(input?.accountId), userId, workspaceId, status: 'active' } })
  if (!acc) throw new Error('Connect an account first')
  const mediaUrls = (Array.isArray(input?.mediaUrls) ? input.mediaUrls : []).map(String).slice(0, 4)
  for (const u of mediaUrls) {
    const m = /^\/uploads\/([A-Za-z0-9._-]+)$/.exec(u)
    if (!m) throw new Error('Invalid media')
    const owned = await prisma.mediaFile.findFirst({ where: { storedName: m[1], userId }, select: { id: true } })
    if (!owned) throw new Error('Invalid media')
  }
  const job = await prisma.publishJob.create({
    data: { workspaceId, provider: acc.network, accountId: acc.id, text, mediaUrls, scheduledFor: when, createdBy: userId },
  })
  return { id: job.id }
}

export async function cancelSocialJob(ctx: ApiCtx | null, workspaceId: string, jobId: string) {
  const userId = await me(ctx, workspaceId)
  await prisma.publishJob.updateMany({ where: { id: String(jobId), workspaceId, createdBy: userId, status: { in: ['queued', 'failed'] } }, data: { status: 'canceled' } })
}

export async function retrySocialJob(ctx: ApiCtx | null, workspaceId: string, jobId: string) {
  const userId = await me(ctx, workspaceId)
  await prisma.publishJob.updateMany({ where: { id: String(jobId), workspaceId, createdBy: userId, status: 'failed' }, data: { status: 'queued', attempts: 0, error: null, scheduledFor: new Date() } })
}

export const socialHandlers: Record<string, Handler> = {
  getSocialState: getSocialState as unknown as Handler,
  connectBluesky: connectBluesky as unknown as Handler,
  disconnectAccount: disconnectAccount as unknown as Handler,
  scheduleSocialPost: scheduleSocialPost as unknown as Handler,
  cancelSocialJob: cancelSocialJob as unknown as Handler,
  retrySocialJob: retrySocialJob as unknown as Handler,
}
