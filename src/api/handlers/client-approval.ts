import { prisma } from '@/lib/prisma'
import type { ApiCtx } from '../context'
import { requireUserCtx, requireWorkspaceAccessCtx } from '../guards'
import type { Handler } from '../rpc'
import { createNotification } from '@/lib/notifications/create'
import { canTransition, isContentStatus } from '@/lib/content/workflow'
import type { ClientApprovalInfo } from '@/types'
import { randomBytes } from 'crypto'

const REMINDER_EVERY_MS = 24 * 3600_000
const MAX_REMINDERS = 3
const base = () => process.env.NEXT_PUBLIC_APP_URL || 'https://marktos.online'

async function currentVersion(contentId: string): Promise<number> {
  const last = await prisma.contentVersion.findFirst({ where: { contentId }, orderBy: { version: 'desc' }, select: { version: true } })
  return (last?.version ?? 0) + 1
}

async function build(contentId: string): Promise<ClientApprovalInfo> {
  const [content, share, history, version] = await Promise.all([
    prisma.content.findUnique({ where: { id: contentId }, select: { status: true } }),
    prisma.contentShare.findFirst({ where: { contentId, revokedAt: null } }),
    prisma.contentApproval.findMany({ where: { contentId }, orderBy: { createdAt: 'desc' }, take: 30 }),
    currentVersion(contentId),
  ])
  return {
    share_id: share?.id ?? null,
    public_id: share?.publicId ?? null,
    enabled: !!share?.approvalEnabled,
    auto_approve_hours: share?.autoApproveHours ?? null,
    client_email: share?.clientEmail ?? null,
    requested_at: share?.approvalRequestedAt?.toISOString() ?? null,
    reminder_count: share?.reminderCount ?? 0,
    version,
    status: content?.status ?? 'draft',
    history: history.map((h) => ({ id: h.id, version: h.version, decision: h.decision, comment: h.comment, client_name: h.clientName, source: h.source, created_at: h.createdAt.toISOString() })),
  }
}

async function loadManaged(ctx: ApiCtx | null, contentId: string) {
  requireUserCtx(ctx)
  const content = await prisma.content.findUnique({ where: { id: contentId }, select: { id: true, workspaceId: true, status: true, title: true, caption: true } })
  if (!content) throw new Error('Content not found')
  const { permissions } = await requireWorkspaceAccessCtx(ctx, content.workspaceId)
  if (!permissions.includes('content_approve')) throw new Error('Forbidden')
  return content
}

export async function getClientApproval(ctx: ApiCtx | null, contentId: string): Promise<ClientApprovalInfo> {
  requireUserCtx(ctx)
  const content = await prisma.content.findUnique({ where: { id: contentId }, select: { workspaceId: true } })
  if (!content) throw new Error('Content not found')
  await requireWorkspaceAccessCtx(ctx, content.workspaceId)
  return build(contentId)
}

export async function setClientApproval(
  ctx: ApiCtx | null,
  contentId: string,
  opts: { enabled: boolean; autoApproveHours?: number | null; clientEmail?: string | null },
): Promise<ClientApprovalInfo> {
  const content = await loadManaged(ctx, contentId)
  const { user } = requireUserCtx(ctx)
  const email = opts.clientEmail?.trim().toLowerCase() || null
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Invalid client email')
  let hours: number | null = opts.autoApproveHours ?? null
  if (hours !== null) {
    if (!Number.isFinite(hours) || hours < 24 || hours > 168) throw new Error('Auto-approve must be between 24 and 168 hours')
    hours = Math.round(hours)
  }

  let share = await prisma.contentShare.findFirst({ where: { contentId, revokedAt: null } })
  if (!share) share = await prisma.contentShare.create({ data: { contentId, publicId: randomBytes(16).toString('base64url'), createdBy: user.id } })

  if (!opts.enabled) {
    await prisma.contentShare.update({ where: { id: share.id }, data: { approvalEnabled: false } })
    return build(contentId)
  }

  // A request needs the post in review. Draft / changes_requested / failed can all move there.
  if (isContentStatus(content.status) && content.status !== 'in_review') {
    if (canTransition(content.status, 'in_review')) {
      await prisma.content.update({ where: { id: contentId }, data: { status: 'in_review', updatedAt: new Date() } })
    } else {
      throw new Error(`A post that is ${content.status} cannot be sent for client approval`)
    }
  }
  await prisma.contentShare.update({
    where: { id: share.id },
    data: { approvalEnabled: true, autoApproveHours: hours, clientEmail: email, approvalRequestedAt: new Date(), reminderCount: 0, lastReminderAt: null },
  })
  if (email) {
    const ws = await prisma.workspace.findUnique({ where: { id: content.workspaceId }, select: { name: true } })
    const { sendClientApprovalEmail } = await import('@/lib/resend/send')
    await sendClientApprovalEmail(email, {
      workspaceName: ws?.name ?? '',
      title: (content.title || content.caption || '').slice(0, 120),
      url: `${base()}/share/content/${share.publicId}`,
      reminder: false,
      autoApproveHours: hours,
    }).catch((e) => console.error('[approval] email failed', e))
  }
  return build(contentId)
}

// ---------- public (no login) ----------

export interface PublicApprovalState {
  enabled: boolean
  status: string
  version: number
  auto_approve_at: string | null
  history: ClientApprovalInfo['history']
}

export async function getPublicApprovalState(_ctx: ApiCtx | null, publicId: string): Promise<PublicApprovalState | null> {
  const share = await prisma.contentShare.findFirst({ where: { publicId, revokedAt: null } })
  if (!share) return null
  const info = await build(share.contentId)
  const auto = share.approvalEnabled && share.autoApproveHours && share.approvalRequestedAt
    ? new Date(share.approvalRequestedAt.getTime() + share.autoApproveHours * 3600_000).toISOString()
    : null
  return { enabled: share.approvalEnabled, status: info.status, version: info.version, auto_approve_at: auto, history: info.history.map((h) => ({ ...h })) }
}

const hits = new Map<string, number[]>()
function limited(key: string) {
  const now = Date.now()
  const arr = (hits.get(key) ?? []).filter((t) => now - t < 60_000)
  arr.push(now)
  hits.set(key, arr)
  if (hits.size > 2000) hits.clear()
  return arr.length > 10
}

async function notifyTeam(contentId: string, workspaceId: string, title: string, body: string) {
  const [ws, c] = await Promise.all([
    prisma.workspace.findUnique({ where: { id: workspaceId }, select: { ownerId: true } }),
    prisma.content.findUnique({ where: { id: contentId }, select: { assignedTo: true } }),
  ])
  const ids = new Set<string>([ws?.ownerId, c?.assignedTo].filter((x): x is string => !!x))
  for (const userId of ids) await createNotification({ userId, type: 'CLIENT_APPROVAL', title, body, link: `/workspace/${workspaceId}/content` })
}

export async function submitClientDecision(
  _ctx: ApiCtx | null,
  publicId: string,
  decision: 'approved' | 'changes_requested',
  comment?: string,
  clientName?: string,
): Promise<{ status: string }> {
  if (limited(publicId)) throw new Error('Too many requests, try again in a minute')
  if (decision !== 'approved' && decision !== 'changes_requested') throw new Error('Invalid decision')
  const note = (comment ?? '').trim().slice(0, 2000)
  const name = (clientName ?? '').trim().slice(0, 80) || null
  if (decision === 'changes_requested' && !note) throw new Error('Please tell us what to change')

  const share = await prisma.contentShare.findFirst({ where: { publicId, revokedAt: null } })
  if (!share || !share.approvalEnabled) throw new Error('This approval link is not active')
  const content = await prisma.content.findFirst({ where: { id: share.contentId, deletedAt: null } })
  if (!content) throw new Error('Content not found')
  if (content.status !== 'in_review') throw new Error('This post is no longer waiting for approval')

  const version = await currentVersion(content.id)
  const now = new Date()
  await prisma.$transaction([
    prisma.content.update({
      where: { id: content.id },
      data: decision === 'approved'
        ? { status: 'approved', approvedAt: now, updatedAt: now }
        : { status: 'changes_requested', reviewNotes: note, updatedAt: now },
    }),
    prisma.contentApproval.create({ data: { contentId: content.id, version, decision, comment: note || null, clientName: name, source: 'client' } }),
    prisma.contentShare.update({ where: { id: share.id }, data: { approvalEnabled: false } }),
  ])
  const who = name || 'Client'
  await notifyTeam(content.id, content.workspaceId, decision === 'approved' ? 'Client approved a post' : 'Client requested changes',
    decision === 'approved' ? `${who} approved "${(content.title || content.caption).slice(0, 60)}"` : `${who}: ${note.slice(0, 160)}`)
  return { status: decision }
}

/** Hourly: send reminders and apply optional auto-approval. */
export async function processClientApprovals(): Promise<{ reminded: number; autoApproved: number }> {
  const now = Date.now()
  const shares = await prisma.contentShare.findMany({ where: { approvalEnabled: true, revokedAt: null, approvalRequestedAt: { not: null } } })
  let reminded = 0
  let autoApproved = 0
  for (const s of shares) {
    try {
      const content = await prisma.content.findFirst({ where: { id: s.contentId, deletedAt: null } })
      if (!content || content.status !== 'in_review') {
        await prisma.contentShare.update({ where: { id: s.id }, data: { approvalEnabled: false } })
        continue
      }
      const requested = s.approvalRequestedAt!.getTime()
      if (s.autoApproveHours && now - requested >= s.autoApproveHours * 3600_000) {
        const version = await currentVersion(content.id)
        const at = new Date()
        await prisma.$transaction([
          prisma.content.update({ where: { id: content.id }, data: { status: 'approved', approvedAt: at, updatedAt: at } }),
          prisma.contentApproval.create({ data: { contentId: content.id, version, decision: 'approved', comment: `Auto-approved after ${s.autoApproveHours}h without a reply`, source: 'auto' } }),
          prisma.contentShare.update({ where: { id: s.id }, data: { approvalEnabled: false } }),
        ])
        await notifyTeam(content.id, content.workspaceId, 'Post auto-approved', `"${(content.title || content.caption).slice(0, 60)}" was approved automatically after ${s.autoApproveHours}h without a reply`)
        autoApproved++
        continue
      }
      const lastTouch = (s.lastReminderAt ?? s.approvalRequestedAt!).getTime()
      if (s.clientEmail && s.reminderCount < MAX_REMINDERS && now - lastTouch >= REMINDER_EVERY_MS) {
        const ws = await prisma.workspace.findUnique({ where: { id: content.workspaceId }, select: { name: true } })
        const { sendClientApprovalEmail } = await import('@/lib/resend/send')
        await sendClientApprovalEmail(s.clientEmail, { workspaceName: ws?.name ?? '', title: (content.title || content.caption || '').slice(0, 120), url: `${base()}/share/content/${s.publicId}`, reminder: true, autoApproveHours: s.autoApproveHours })
        await prisma.contentShare.update({ where: { id: s.id }, data: { reminderCount: { increment: 1 }, lastReminderAt: new Date() } })
        reminded++
      }
    } catch (e) {
      console.error('[approval] process failed', s.id, e)
    }
  }
  return { reminded, autoApproved }
}

export function startApprovalWorker() {
  const t = setInterval(() => void processClientApprovals().catch((e) => console.error('[approval] tick', e)), 10 * 60_000)
  t.unref?.()
  const first = setTimeout(() => void processClientApprovals().catch((e) => console.error('[approval] first tick', e)), 60_000)
  first.unref?.()
  console.log('[approval] worker started (10m tick)')
}

export const clientApprovalHandlers: Record<string, Handler> = {
  getClientApproval: getClientApproval as unknown as Handler,
  setClientApproval: setClientApproval as unknown as Handler,
  getPublicApprovalState: getPublicApprovalState as unknown as Handler,
  submitClientDecision: submitClientDecision as unknown as Handler,
}
