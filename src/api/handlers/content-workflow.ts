
import { prisma } from '@/lib/prisma'
import { canTransition, isContentStatus, type ContentStatus } from '@/lib/content/workflow'

export interface ContentRow {
  id: string
  workspace_id: string
  title: string
  status: string
  assigned_to: string | null
  reviewer_id: string | null
}

export interface ContentWorkflowResult {
  success: boolean
  content_id: string
  status: ContentStatus
}


import type { ApiCtx } from '../context'
import { assertWorkspaceWritable, requireUserCtx, requireWorkspaceAccessCtx } from '../guards'
import type { Handler } from '../rpc'
async function loadContent(id: string): Promise<ContentRow> {
  const content = await prisma.content.findUnique({
    where: { id },
    select: { id: true, workspaceId: true, title: true, status: true, assignedTo: true, reviewerId: true },
  })

  if (!content) throw new Error('Content not found')
  return {
    id: content.id,
    workspace_id: content.workspaceId,
    title: content.title,
    status: content.status,
    assigned_to: content.assignedTo,
    reviewer_id: content.reviewerId,
  }
}

function mapContentUpdate(
  extra: Record<string, unknown>,
  status: string,
): Record<string, unknown> {
  const data: Record<string, unknown> = { status, updatedAt: new Date() }
  for (const [key, value] of Object.entries(extra)) {
    if (key === 'submitted_for_review_at') data.submittedForReviewAt = value
    else if (key === 'reviewer_id') data.reviewerId = value
    else if (key === 'review_notes') data.reviewNotes = value
    else if (key === 'approved_by') data.approvedBy = value
    else if (key === 'approved_at') data.approvedAt = value
  }
  return data
}

export async function transition(ctx: ApiCtx | null, 
  contentId: string,
  to: ContentStatus,
  extra: Record<string, unknown>,
  permission: 'manager_or_assignee' | 'manager_or_reviewer' | 'manager',
) {
  const { user } = requireUserCtx(ctx)
  const content = await loadContent(contentId)

  const { role } = await requireWorkspaceAccessCtx(ctx, content.workspace_id)
  await assertWorkspaceWritable(ctx, content.workspace_id)
  const isManager = role === 'admin' || role === 'manager'

  const allowed =
    permission === 'manager'
      ? isManager
      : permission === 'manager_or_reviewer'
        ? isManager || content.reviewer_id === user.id
        : isManager || content.assigned_to === user.id

  if (!allowed) throw new Error('Forbidden')

  if (!isContentStatus(content.status) || !canTransition(content.status, to)) {
    throw new Error(`Cannot move content from ${content.status} to ${to}`)
  }

  await prisma.content.update({
    where: { id: contentId },
    data: mapContentUpdate(extra, to) as Record<string, unknown> & { status: string },
  })
  return { success: true, content_id: contentId, status: to } satisfies ContentWorkflowResult
}

export async function submitContentForReview(ctx: ApiCtx | null, contentId: string): Promise<ContentWorkflowResult> {
  const result = await transition(ctx, contentId, 'in_review', { submitted_for_review_at: new Date().toISOString() }, 'manager_or_assignee')

  // Trigger 10 — content sent for review: notify reviewer (fire-and-forget)
  try {
    const { user } = requireUserCtx(ctx)
    const content = await loadContent(contentId)
    if (content.reviewer_id) {
      notifyReviewRequested(content, user.id).catch(() => {})
    }
  } catch {
    // FCM must never break the workflow transition
  }

  return result
}

export async function requestContentChanges(ctx: ApiCtx | null, 
  contentId: string,
  notes: string,
): Promise<ContentWorkflowResult> {
  const { user } = requireUserCtx(ctx)
  const content = await loadContent(contentId)
  const { role } = await requireWorkspaceAccessCtx(ctx, content.workspace_id)
  const isManager = role === 'admin' || role === 'manager'

  if (!isManager && content.reviewer_id !== user.id) throw new Error('Forbidden')

  await assertWorkspaceWritable(ctx, content.workspace_id)
  const trimmed = notes.trim()
  if (!trimmed) throw new Error('Review notes are required when requesting changes')

  if (!isContentStatus(content.status) || !canTransition(content.status, 'changes_requested')) {
    throw new Error(`Cannot move content from ${content.status} to changes_requested`)
  }

  await prisma.content.update({
    where: { id: contentId },
    data: {
      status: 'changes_requested',
      reviewerId: isManager ? content.reviewer_id : user.id,
      reviewNotes: trimmed,
      updatedAt: new Date(),
    },
  })

  // Trigger 12 — changes requested: notify assignee (author substitute;
  // Content has no authorId column). Fire-and-forget.
  if (content.assigned_to) {
    notifyReviewDecision(content, user.id, 'changes').catch(() => {})
  }
  return { success: true, content_id: contentId, status: 'changes_requested' } satisfies ContentWorkflowResult
}

export async function approveContent(ctx: ApiCtx | null, contentId: string): Promise<ContentWorkflowResult> {
  const { user } = requireUserCtx(ctx)
  const content = await loadContent(contentId)
  const { role } = await requireWorkspaceAccessCtx(ctx, content.workspace_id)
  const isManager = role === 'admin' || role === 'manager'

  if (!isManager && content.reviewer_id !== user.id) throw new Error('Forbidden')

  await assertWorkspaceWritable(ctx, content.workspace_id)
  if (!isContentStatus(content.status) || !canTransition(content.status, 'approved')) {
    throw new Error(`Cannot move content from ${content.status} to approved`)
  }

  await prisma.content.update({
    where: { id: contentId },
    data: {
      status: 'approved',
      reviewerId: isManager ? content.reviewer_id : user.id,
      approvedBy: user.id,
      approvedAt: new Date(),
      updatedAt: new Date(),
    },
  })

  // Trigger 11 — content approved: notify assignee (author substitute).
  // Fire-and-forget.
  if (content.assigned_to) {
    notifyReviewDecision(content, user.id, 'approved').catch(() => {})
  }
  return { success: true, content_id: contentId, status: 'approved' } satisfies ContentWorkflowResult
}

export async function markContentReady(ctx: ApiCtx | null, contentId: string): Promise<ContentWorkflowResult> {
  return transition(ctx, contentId, 'ready', {}, 'manager')
}

export async function getReviewQueue(ctx: ApiCtx | null, workspaceId: string): Promise<ContentRow[]> {
  const { user } = requireUserCtx(ctx)
  const { role } = await requireWorkspaceAccessCtx(ctx, workspaceId)

  const where: {
    workspaceId: string
    status: string
    deletedAt: null
    reviewerId?: string
  } = { workspaceId, status: 'in_review', deletedAt: null }

  if (role !== 'admin' && role !== 'manager') {
    where.reviewerId = user.id
  }

  const rows = await prisma.content.findMany({ take: 2000,
    where,
    select: { id: true, workspaceId: true, title: true, status: true, assignedTo: true, reviewerId: true },
  })

  return rows.map((c) => ({
    id: c.id,
    workspace_id: c.workspaceId,
    title: c.title,
    status: c.status,
    assigned_to: c.assignedTo,
    reviewer_id: c.reviewerId,
  }))
}

// ============================================================
// FCM notification helpers (fire-and-forget; callers attach
// .catch(() => {}) so a failed push never breaks the workflow).
// ============================================================

async function notifyReviewRequested(content: ContentRow, authorId: string): Promise<void> {
  const { sendFcmToUser, getNotifyName, getNotifyWorkspaceName } = await import('@/lib/fcm/send')
  const { FCM_MESSAGES } = await import('@/lib/fcm/messages')
  const [authorName, workspaceName] = await Promise.all([
    getNotifyName(authorId),
    getNotifyWorkspaceName(content.workspace_id),
  ])
  await sendFcmToUser(
    content.reviewer_id as string,
    FCM_MESSAGES.CONTENT_SENT_FOR_REVIEW(content.title, authorName, workspaceName),
    undefined,
    'CONTENT_SENT_FOR_REVIEW',
    `/workspace/${content.workspace_id}/content/${content.id}`
  )
}

async function notifyReviewDecision(
  content: ContentRow,
  reviewerId: string,
  decision: 'approved' | 'changes',
): Promise<void> {
  const { sendFcmToUser, getNotifyName } = await import('@/lib/fcm/send')
  const { FCM_MESSAGES } = await import('@/lib/fcm/messages')
  const reviewerName = await getNotifyName(reviewerId)
  const message =
    decision === 'approved'
      ? FCM_MESSAGES.CONTENT_APPROVED(content.title, reviewerName)
      : FCM_MESSAGES.CONTENT_CHANGES_REQUESTED(content.title, reviewerName)
  await sendFcmToUser(
    content.assigned_to as string,
    message,
    undefined,
    decision === 'approved' ? 'CONTENT_APPROVED' : 'CONTENT_CHANGES_REQUESTED',
    `/workspace/${content.workspace_id}/content/${content.id}`
  )
}

export const contentWorkflowHandlers: Record<string, Handler> = {
  submitContentForReview: submitContentForReview as unknown as Handler,
  requestContentChanges: requestContentChanges as unknown as Handler,
  approveContent: approveContent as unknown as Handler,
  markContentReady: markContentReady as unknown as Handler,
  getReviewQueue: getReviewQueue as unknown as Handler,
}
