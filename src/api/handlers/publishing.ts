import { prisma } from '@/lib/prisma'
import { encryptToken } from '@/lib/crypto'
import { PUBLISHERS, getPublisher, type ProviderId } from '@/lib/publishing'
import { loadConnectionConfig, tick } from '@/lib/publishing/worker'
import type { ApiCtx } from '../context'
import { requireUserCtx, requireWorkspaceOwnerCtx } from '../guards'
import type { Handler } from '../rpc'
import { isAdminUser } from './admin'

/** Provider choice and keys: platform owner only, enforced here and not just hidden in the UI. */
async function requirePlatformOwnerCtx(ctx: ApiCtx | null, workspaceId: string) {
  await requireWorkspaceOwnerCtx(ctx, workspaceId)
  if (!(await isAdminUser(requireUserCtx(ctx).user.id))) throw new Error('Forbidden')
}

const MAX_TEXT = 3000
const MAX_FIELD = 2000

function spec(provider: string) {
  const p = getPublisher(provider)
  if (!p) throw new Error('Unknown provider')
  return p
}

export async function getPublishingState(ctx: ApiCtx | null, workspaceId: string) {
  await requireWorkspaceOwnerCtx(ctx, workspaceId, 'channels')
  const [conns, jobs] = await Promise.all([
    prisma.publishingConnection.findMany({ where: { workspaceId } }),
    prisma.publishJob.findMany({ where: { workspaceId }, orderBy: { createdAt: 'desc' }, take: 20 }),
  ])
  const providers = (Object.keys(PUBLISHERS) as ProviderId[]).map((id) => {
    const s = PUBLISHERS[id].spec
    const conn = conns.find((c) => c.provider === id)
    const cfg = conn ? loadConnectionConfig(conn) : {}
    const values: Record<string, string> = {}
    const secretSet: string[] = []
    for (const f of s.fields) {
      if (f.secret) {
        if (cfg[f.key]) secretSet.push(f.key) // presence only, never the value
      } else if (cfg[f.key]) values[f.key] = cfg[f.key]
    }
    return {
      ...s,
      connected: !!conn,
      isActive: !!conn?.isActive,
      values,
      secretSet,
      lastCheckedAt: conn?.lastCheckedAt?.toISOString() ?? null,
      lastStatus: conn?.lastStatus ?? null,
      lastError: conn?.lastError ?? null,
    }
  })
  return {
    providers,
    activeProvider: conns.find((c) => c.isActive)?.provider ?? null,
    jobs: jobs.map((j) => ({
      id: j.id, text: j.text, provider: j.provider, status: j.status, attempts: j.attempts,
      scheduledFor: j.scheduledFor.toISOString(), publishedAt: j.publishedAt?.toISOString() ?? null,
      externalUrl: j.externalUrl, error: j.error,
    })),
  }
}

export async function saveConnection(ctx: ApiCtx | null, workspaceId: string, provider: string, values: Record<string, string>) {
  await requirePlatformOwnerCtx(ctx, workspaceId)
  const user = requireUserCtx(ctx)
  const p = spec(provider)
  const existing = await prisma.publishingConnection.findUnique({ where: { workspaceId_provider: { workspaceId, provider } } })
  const merged = existing ? loadConnectionConfig(existing) : {}
  const settings: Record<string, string> = {}
  const secrets: Record<string, string> = {}
  for (const f of p.spec.fields) {
    const raw = typeof values?.[f.key] === 'string' ? values[f.key].trim() : ''
    if (raw.length > MAX_FIELD) throw new Error(`${f.label} is too long`)
    // blank secret = keep the stored value; blank plain field = clear it
    const v = f.secret ? raw || merged[f.key] || '' : raw
    if (f.required && !v) throw new Error(`${f.label} is required`)
    // The API URL is user supplied and our server calls it, so it must be https:
    // the adapters refuse plain http and private-network hosts (see postiz.ts).
    if (f.key === 'apiUrl' && v && !/^https:\/\/[^\s]+$/i.test(v)) throw new Error('API URL must start with https://')
    if (!v) continue
    if (f.secret) secrets[f.key] = v
    else settings[f.key] = v
  }
  const data = {
    settings,
    secretEnc: Object.keys(secrets).length ? encryptToken(JSON.stringify(secrets)) : null,
    updatedBy: user.user.id,
    lastStatus: null,
    lastError: null,
    lastCheckedAt: null,
  }
  await prisma.publishingConnection.upsert({
    where: { workspaceId_provider: { workspaceId, provider } },
    create: { workspaceId, provider, ...data },
    update: data,
  })
}

export async function removeConnection(ctx: ApiCtx | null, workspaceId: string, provider: string) {
  await requirePlatformOwnerCtx(ctx, workspaceId)
  spec(provider)
  await prisma.publishingConnection.deleteMany({ where: { workspaceId, provider } })
}

export async function testConnection(ctx: ApiCtx | null, workspaceId: string, provider: string) {
  await requirePlatformOwnerCtx(ctx, workspaceId)
  const p = spec(provider)
  const conn = await prisma.publishingConnection.findUnique({ where: { workspaceId_provider: { workspaceId, provider } } })
  if (!conn) throw new Error('Save the connection details first')
  const result = await p.check(loadConnectionConfig(conn))
  await prisma.publishingConnection.update({
    where: { id: conn.id },
    data: { lastCheckedAt: new Date(), lastStatus: result.ok ? 'ok' : 'failed', lastError: result.ok ? null : (result.error ?? 'Failed').slice(0, 300) },
  })
  return result
}

export async function setActiveProvider(ctx: ApiCtx | null, workspaceId: string, provider: string | null) {
  await requirePlatformOwnerCtx(ctx, workspaceId)
  if (provider) {
    const p = spec(provider)
    if (!p.spec.implemented) throw new Error(`${p.spec.name} is not enabled yet`)
    const conn = await prisma.publishingConnection.findUnique({ where: { workspaceId_provider: { workspaceId, provider } } })
    if (!conn) throw new Error('Save the connection details first')
  }
  await prisma.$transaction([
    prisma.publishingConnection.updateMany({ where: { workspaceId }, data: { isActive: false } }),
    ...(provider ? [prisma.publishingConnection.updateMany({ where: { workspaceId, provider }, data: { isActive: true } })] : []),
  ])
}

export async function schedulePost(
  ctx: ApiCtx | null,
  workspaceId: string,
  input: { text: string; scheduledFor: string; contentId?: string | null },
) {
  await requireWorkspaceOwnerCtx(ctx, workspaceId, 'publish')
  const user = requireUserCtx(ctx)
  const text = String(input?.text ?? '').trim()
  if (!text) throw new Error('Post text is required')
  if (text.length > MAX_TEXT) throw new Error('Post text is too long')
  const when = new Date(input?.scheduledFor)
  if (Number.isNaN(when.getTime())) throw new Error('Invalid date')
  const active = await prisma.publishingConnection.findFirst({ where: { workspaceId, isActive: true } })
  if (!active) throw new Error('Choose an active publishing provider first')
  let contentId: string | null = null
  let mediaUrls: string[] = []
  if (input.contentId) {
    const c = await prisma.content.findFirst({ where: { id: input.contentId, workspaceId, deletedAt: null }, select: { id: true, mediaUrls: true } })
    if (!c) throw new Error('Content not found')
    contentId = c.id
    // Publish what the post actually shows: the content item's own attachments.
    mediaUrls = (c.mediaUrls ?? []).map(String).filter((u) => u.startsWith('/uploads/') || /^https?:\/\//.test(u))
  }
  const job = await prisma.publishJob.create({
    data: { workspaceId, contentId, provider: active.provider, text, mediaUrls, scheduledFor: when, createdBy: user.user.id },
  })
  return { id: job.id }
}

export async function cancelJob(ctx: ApiCtx | null, workspaceId: string, jobId: string) {
  await requireWorkspaceOwnerCtx(ctx, workspaceId, 'publish')
  await prisma.publishJob.updateMany({ where: { id: jobId, workspaceId, status: { in: ['queued', 'failed'] } }, data: { status: 'canceled' } })
}

export async function retryJob(ctx: ApiCtx | null, workspaceId: string, jobId: string) {
  await requireWorkspaceOwnerCtx(ctx, workspaceId, 'publish')
  await prisma.publishJob.updateMany({ where: { id: jobId, workspaceId, status: 'failed' }, data: { status: 'queued', attempts: 0, error: null, scheduledFor: new Date() } })
  void tick()
}

export const publishingHandlers: Record<string, Handler> = {
  getPublishingState: getPublishingState as unknown as Handler,
  saveConnection: saveConnection as unknown as Handler,
  removeConnection: removeConnection as unknown as Handler,
  testConnection: testConnection as unknown as Handler,
  setActiveProvider: setActiveProvider as unknown as Handler,
  schedulePost: schedulePost as unknown as Handler,
  cancelJob: cancelJob as unknown as Handler,
  retryJob: retryJob as unknown as Handler,
}
