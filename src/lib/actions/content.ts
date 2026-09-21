'use server'

import { revalidatePath } from 'next/cache'
import { requireUser, requireWorkspaceOwner, requireContentOwner, requireWorkspaceAccess } from '@/lib/actions/auth'
import { prisma } from '@/lib/prisma'
import { mapContent as toContent } from '@/lib/mappers'
import { checkMonthlyPostLimit } from '@/lib/actions/billing'
import { assertNotPast } from '@/lib/calendar/validation'
import type { Content } from '@/types'

type ContentRow = Content & { approver_name: string | null }

async function enrichApproverNames(rows: Content[]): Promise<ContentRow[]> {
  const ids = [...new Set(rows.map((r) => r.approved_by).filter((id): id is string => !!id))]
  if (ids.length === 0) return rows.map((r) => ({ ...r, approver_name: null }))

  const profiles = await prisma.profile.findMany({
    where: { userId: { in: ids } },
    select: { userId: true, displayName: true },
  })
  const nameMap = new Map(profiles.map((p) => [p.userId, p.displayName]))

  return rows.map((r) => ({ ...r, approver_name: r.approved_by ? nameMap.get(r.approved_by) ?? null : null }))
}

export async function getPlannedContent(workspaceId: string, monthStart: string, monthEnd: string) {
  await requireWorkspaceAccess(workspaceId)

  const contents = await prisma.content.findMany({
    where: {
      workspaceId,
      deletedAt: null,
      plannedAt: { gte: new Date(monthStart), lt: new Date(monthEnd) },
    },
    orderBy: { plannedAt: 'asc' },
  })

  return contents.map(toContent)
}

export async function getContents(workspaceId: string) {
  await requireWorkspaceAccess(workspaceId)

  const contents = await prisma.content.findMany({
    where: { workspaceId, deletedAt: null },
    orderBy: { updatedAt: 'desc' },
  })

  return enrichApproverNames(contents.map(toContent))
}

export async function getContent(id: string) {
  const content = await prisma.content.findUnique({ where: { id } })
  if (!content) throw new Error('Content not found')
  await requireWorkspaceAccess(content.workspaceId)

  const [enriched] = await enrichApproverNames([toContent(content)])
  return enriched
}

export interface CreateContentData {
  platform?: Content['platform']
  platforms?: Content['platforms']
  title?: string
  caption?: string
  status?: Content['status']
  assigned_to?: string | null
  campaign_id?: string | null
  media_urls?: string[]
  planned_at?: string | null
}

export async function createContent(workspaceId: string, data: CreateContentData = {}) {
  const { user } = await requireWorkspaceOwner(workspaceId)

  const limitCheck = await checkMonthlyPostLimit(workspaceId)
  if (!limitCheck.allowed) {
    throw new Error(
      `You've reached the monthly limit of ${limitCheck.limit} posts on the Free plan. Upgrade to Pro for unlimited posts.`,
    )
  }

  if (data.assigned_to) await assertAssigneeIsMember(workspaceId, data.assigned_to)
  if (data.planned_at) assertNotPast(data.planned_at, 'planned date')

  const platforms = data.platforms?.length
    ? data.platforms
    : data.platform
      ? [data.platform]
      : []

  const inserted = await prisma.content.create({
    data: {
      workspaceId,
      title: data.title ?? '',
      caption: data.caption ?? '',
      platform: platforms[0] ?? 'instagram',
      platforms,
      status: data.status ?? 'draft',
      assignedTo: data.assigned_to ?? null,
      campaignId: data.campaign_id ?? null,
      mediaUrls: data.media_urls ?? [],
      plannedAt: data.planned_at ?? null,
    },
  })

  revalidatePath('/content')
  revalidatePath('/calendar')

  // Trigger 13 — content assigned on create (fire-and-forget, never breaks save)
  if (inserted.assignedTo) {
    notifyContentAssigned(inserted.assignedTo, user.id, workspaceId, inserted.id, inserted.title).catch(() => {})
  }

  return toContent(inserted)
}

export async function duplicateContent(id: string) {
  const original = await prisma.content.findUnique({ where: { id } })
  if (!original) throw new Error('Content not found')
  await requireWorkspaceAccess(original.workspaceId, 'manager')

  const limitCheck = await checkMonthlyPostLimit(original.workspaceId)
  if (!limitCheck.allowed) {
    throw new Error(
      `You've reached the monthly limit of ${limitCheck.limit} posts on the Free plan. Upgrade to Pro for unlimited posts.`,
    )
  }

  const copy = await prisma.content.create({
    data: {
      workspaceId: original.workspaceId,
      title: original.title ? `${original.title} (copy)` : '',
      caption: original.caption ?? '',
      platform: original.platform ?? 'instagram',
      platforms: (original.platforms as string[] | null)?.length
        ? (original.platforms as string[])
        : [original.platform ?? 'instagram'],
      status: 'draft',
      assignedTo: null,
      reviewerId: null,
      reviewNotes: null,
      submittedForReviewAt: null,
      approvedBy: null,
      approvedAt: null,
      plannedAt: null,
      campaignId: original.campaignId ?? null,
      mediaUrls: original.mediaUrls ?? [],
    },
  })

  revalidatePath('/content')
  revalidatePath('/calendar')
  return toContent(copy)
}

const CONTENT_FIELD_MAP: Record<string, string> = {
  workspace_id: 'workspaceId',
  title: 'title',
  caption: 'caption',
  platform: 'platform',
  platforms: 'platforms',
  status: 'status',
  campaign_id: 'campaignId',
  media_urls: 'mediaUrls',
  scheduled_at: 'scheduledAt',
  planned_at: 'plannedAt',
  published_at: 'publishedAt',
  assigned_to: 'assignedTo',
  reviewer_id: 'reviewerId',
  review_notes: 'reviewNotes',
  submitted_for_review_at: 'submittedForReviewAt',
  approved_by: 'approvedBy',
  approved_at: 'approvedAt',
  created_at: 'createdAt',
  updated_at: 'updatedAt',
  deleted_at: 'deletedAt',
}

const CONTENT_DATE_FIELDS = new Set([
  'scheduled_at',
  'planned_at',
  'published_at',
  'submitted_for_review_at',
  'approved_at',
])

export async function updateContent(id: string, updates: Partial<Content>) {
  const { user } = await requireUser()

  const content = await prisma.content.findUnique({
    where: { id },
    select: { id: true, workspaceId: true, title: true, status: true, assignedTo: true },
  })
  if (!content) throw new Error('Content not found')

  const { role } = await requireWorkspaceAccess(content.workspaceId)

  const isManager = role === 'manager' || role === 'admin'
  const isAssigned = content.assignedTo === user.id

  if (!isManager) {
    if (!isAssigned) throw new Error('Forbidden')
    const forbidden: (keyof Content)[] = ['status', 'assigned_to', 'reviewer_id', 'review_notes']
    const touchesForbidden = forbidden.some((key) => (updates as Record<string, unknown>)[key] !== undefined)
    if (touchesForbidden) throw new Error('Forbidden')
  }

  if (updates.assigned_to !== undefined && updates.assigned_to !== null && isManager) {
    await assertAssigneeIsMember(content.workspaceId, updates.assigned_to)
  }

  if (updates.planned_at !== undefined && updates.planned_at !== null) {
    assertNotPast(updates.planned_at, 'planned date')
  }

  const safe: Record<string, unknown> = { ...updates }
  delete safe['workspace_id']
  delete safe['id']
  delete safe['created_at']
  delete safe['updated_at']
  delete safe['deleted_at']

  const data: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(safe)) {
    const camel = CONTENT_FIELD_MAP[key] ?? key
    if (value !== undefined && CONTENT_DATE_FIELDS.has(key) && value !== null) {
      data[camel] = new Date(value as string)
    } else {
      data[camel] = value
    }
  }
  data.updatedAt = new Date()

  await prisma.content.update({ where: { id }, data })

  // Trigger 13 — content reassigned (fire-and-forget, never breaks save)
  if (updates.assigned_to !== undefined) {
    const nextAssignee = (updates.assigned_to as string | null) || null
    if (nextAssignee && nextAssignee !== content.assignedTo) {
      notifyContentAssigned(nextAssignee, user.id, content.workspaceId, id, content.title).catch(() => {})
    }
  }

  if (safe.status && safe.status !== content.status) {
    const planningStatusMap: Record<string, string> = {
      draft: 'draft',
      in_review: 'draft',
      changes_requested: 'draft',
      approved: 'scheduled',
      ready: 'published',
    }
    const planningStatus = planningStatusMap[safe.status as string]
    if (planningStatus) {
      await prisma.planningItem.updateMany({
        where: { contentId: id, deletedAt: null },
        data: { status: planningStatus, updatedAt: new Date() },
      })
    }
  }

  revalidatePath('/content')
  revalidatePath('/calendar')
  revalidatePath('/planning')
}

async function assertAssigneeIsMember(workspaceId: string, assigneeId: string) {
  const member = await prisma.workspaceMember.findFirst({
    where: { workspaceId, userId: assigneeId, acceptedAt: { not: null } },
    select: { id: true },
  })
  if (!member) throw new Error('Assignee must be a member of this workspace')
}

// FCM helper (fire-and-forget; caller attaches .catch(() => {})).
async function notifyContentAssigned(
  assigneeId: string,
  actorId: string,
  workspaceId: string,
  contentId: string,
  title: string,
): Promise<void> {
  const { sendFcmToUser, getNotifyName, getNotifyWorkspaceName } = await import('@/lib/fcm/send')
  const { FCM_MESSAGES } = await import('@/lib/fcm/messages')
  const [assignerName, workspaceName] = await Promise.all([
    getNotifyName(actorId),
    getNotifyWorkspaceName(workspaceId),
  ])
  await sendFcmToUser(
    assigneeId,
    FCM_MESSAGES.CONTENT_ASSIGNED(title, assignerName, workspaceName),
    undefined,
    'CONTENT_ASSIGNED',
    `/workspace/${workspaceId}/content/${contentId}` // Need to pass contentId down
  )
}

export async function softDeleteContent(id: string) {
  await requireContentOwner(id)

  await prisma.content.update({ where: { id }, data: { deletedAt: new Date() } })

  revalidatePath('/content')
  revalidatePath('/calendar')
  revalidatePath('/planning')
}

export async function restoreContent(id: string) {
  await requireContentOwner(id)

  const data = await prisma.content.update({
    where: { id },
    data: { deletedAt: null, updatedAt: new Date() },
  })
  revalidatePath('/content')
  return toContent(data)
}
