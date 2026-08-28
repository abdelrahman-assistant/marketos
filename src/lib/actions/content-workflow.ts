'use server'

import { revalidatePath } from 'next/cache'
import { requireUser, requireWorkspaceAccess } from '@/lib/actions/auth'
import { prisma } from '@/lib/prisma'
import { canTransition, isContentStatus, type ContentStatus } from '@/lib/content/workflow'

interface ContentRow {
  id: string
  workspace_id: string
  status: string
  assigned_to: string | null
  reviewer_id: string | null
}

export interface ContentWorkflowResult {
  success: boolean
  content_id: string
  status: ContentStatus
}

async function loadContent(id: string): Promise<ContentRow> {
  const content = await prisma.content.findUnique({
    where: { id },
    select: { id: true, workspaceId: true, status: true, assignedTo: true, reviewerId: true },
  })

  if (!content) throw new Error('Content not found')
  return {
    id: content.id,
    workspace_id: content.workspaceId,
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

async function transition(
  contentId: string,
  to: ContentStatus,
  extra: Record<string, unknown>,
  permission: 'manager_or_assignee' | 'manager_or_reviewer' | 'manager',
) {
  const { user } = await requireUser()
  const content = await loadContent(contentId)

  const { role } = await requireWorkspaceAccess(content.workspace_id)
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

  revalidatePath('/content')
  revalidatePath('/planning')
  return { success: true, content_id: contentId, status: to } satisfies ContentWorkflowResult
}

export async function submitContentForReview(contentId: string): Promise<ContentWorkflowResult> {
  return transition(contentId, 'in_review', { submitted_for_review_at: new Date().toISOString() }, 'manager_or_assignee')
}

export async function requestContentChanges(
  contentId: string,
  notes: string,
): Promise<ContentWorkflowResult> {
  const { user } = await requireUser()
  const content = await loadContent(contentId)
  const { role } = await requireWorkspaceAccess(content.workspace_id)
  const isManager = role === 'admin' || role === 'manager'

  if (!isManager && content.reviewer_id !== user.id) throw new Error('Forbidden')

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

  revalidatePath('/content')
  revalidatePath('/planning')
  return { success: true, content_id: contentId, status: 'changes_requested' } satisfies ContentWorkflowResult
}

export async function approveContent(contentId: string): Promise<ContentWorkflowResult> {
  const { user } = await requireUser()
  const content = await loadContent(contentId)
  const { role } = await requireWorkspaceAccess(content.workspace_id)
  const isManager = role === 'admin' || role === 'manager'

  if (!isManager && content.reviewer_id !== user.id) throw new Error('Forbidden')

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

  revalidatePath('/content')
  revalidatePath('/planning')
  return { success: true, content_id: contentId, status: 'approved' } satisfies ContentWorkflowResult
}

export async function markContentReady(contentId: string): Promise<ContentWorkflowResult> {
  return transition(contentId, 'ready', {}, 'manager')
}

export async function getReviewQueue(workspaceId: string): Promise<ContentRow[]> {
  const { user } = await requireUser()
  const { role } = await requireWorkspaceAccess(workspaceId)

  const where: {
    workspaceId: string
    status: string
    deletedAt: null
    reviewerId?: string
  } = { workspaceId, status: 'in_review', deletedAt: null }

  if (role !== 'admin' && role !== 'manager') {
    where.reviewerId = user.id
  }

  const rows = await prisma.content.findMany({
    where,
    select: { id: true, workspaceId: true, status: true, assignedTo: true, reviewerId: true },
  })

  return rows.map((c) => ({
    id: c.id,
    workspace_id: c.workspaceId,
    status: c.status,
    assigned_to: c.assignedTo,
    reviewer_id: c.reviewerId,
  }))
}
