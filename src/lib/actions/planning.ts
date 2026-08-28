'use server'

import { revalidatePath } from 'next/cache'
import { requireUser, requireWorkspaceOwner, requireWorkspaceAccess } from '@/lib/actions/auth'
import { prisma } from '@/lib/prisma'
import type { Prisma } from '@prisma/client'
import { mapPlanningItem } from '@/lib/mappers'
import type { PlanningItem } from '@/types'

const PLANNING_ITEM_FIELD_MAP: Record<string, string> = {
  week: 'week',
  planned_date: 'plannedDate',
  platform: 'platform',
  content_type: 'contentType',
  topic: 'topic',
  goal: 'goal',
  content_pillar: 'contentPillar',
  campaign: 'campaign',
  cta: 'cta',
  status: 'status',
  notes: 'notes',
  content_id: 'contentId',
}

function toPrismaPlanningItemUpdate(updates: Record<string, unknown>) {
  const data: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(updates)) {
    const camel = PLANNING_ITEM_FIELD_MAP[key]
    if (camel) data[camel] = value
  }
  data.updatedAt = new Date()
  return data
}

async function getDocumentWorkspaceId(documentId: string) {
  await requireUser()

  const doc = await prisma.planningDocument.findUnique({
    where: { id: documentId },
    select: { workspaceId: true },
  })

  if (!doc) throw new Error('Planning document not found')
  await requireWorkspaceAccess(doc.workspaceId)
  return doc.workspaceId
}

async function assertPlanningOwner(planningId: string) {
  await requireUser()

  const item = await prisma.planningItem.findUnique({
    where: { id: planningId },
    select: { workspaceId: true, documentId: true },
  })

  if (!item) throw new Error('Planning item not found')
  await requireWorkspaceOwner(item.workspaceId)
  return item
}

// ========== CRUD Actions ==========

export async function listPlanningItems(documentId: string): Promise<PlanningItem[]> {
  await getDocumentWorkspaceId(documentId)
  await requireUser()

  const rows = await prisma.planningItem.findMany({
    where: { documentId, deletedAt: null },
    orderBy: [{ plannedDate: { sort: 'asc', nulls: 'last' } }, { createdAt: 'desc' }],
  })

  return rows.map(mapPlanningItem)
}

export interface CreatePlanningItemData {
  week?: string
  planned_date?: string | null
  platform?: string
  content_type?: string
  topic?: string
  goal?: string
  content_pillar?: string
  campaign?: string | null
  cta?: string | null
  status?: string
  notes?: string | null
}

export async function createPlanningItem(
  documentId: string,
  data: CreatePlanningItemData = {},
): Promise<PlanningItem> {
  const workspaceId = await getDocumentWorkspaceId(documentId)
  await requireUser()

  const created = await prisma.planningItem.create({
    data: {
      workspaceId,
      documentId,
      week: data.week ?? '',
      plannedDate: data.planned_date ?? null,
      platform: data.platform ?? 'instagram',
      contentType: data.content_type ?? 'post',
      topic: data.topic ?? '',
      goal: data.goal ?? '',
      contentPillar: data.content_pillar ?? '',
      campaign: data.campaign ?? null,
      cta: data.cta ?? null,
      status: data.status ?? 'planning',
      notes: data.notes ?? null,
      contentId: null,
    },
  })

  revalidatePath('/planning')
  return mapPlanningItem(created)
}

export async function updatePlanningItem(
  id: string,
  updates: Partial<PlanningItem>,
): Promise<PlanningItem> {
  await assertPlanningOwner(id)
  await requireUser()

  const safe = { ...updates } as Record<string, unknown>
  delete safe['id']
  delete safe['workspace_id']
  delete safe['document_id']
  delete safe['created_at']
  delete safe['deleted_at']

  const updated = await prisma.planningItem.update({
    where: { id },
    data: toPrismaPlanningItemUpdate(safe) as Prisma.PlanningItemUpdateInput,
  })

  revalidatePath('/planning')
  return mapPlanningItem(updated)
}

export async function deletePlanningItem(id: string): Promise<void> {
  await assertPlanningOwner(id)
  await requireUser()

  await prisma.planningItem.update({
    where: { id },
    data: { deletedAt: new Date() },
  })

  revalidatePath('/planning')
}

// ========== Calendar integration ==========

export async function listPlanningItemsInRange(
  workspaceId: string,
  start: string,
  end: string,
): Promise<PlanningItem[]> {
  await requireWorkspaceAccess(workspaceId)
  await requireUser()

  const rows = await prisma.planningItem.findMany({
    where: {
      workspaceId,
      deletedAt: null,
      plannedDate: { gte: new Date(start), lt: new Date(end) },
    },
    orderBy: { plannedDate: 'asc' },
  })

  return rows.map(mapPlanningItem)
}

// ========== Row duplication ==========

export async function duplicatePlanningItem(id: string): Promise<PlanningItem> {
  await assertPlanningOwner(id)
  await requireUser()

  const original = await prisma.planningItem.findUnique({ where: { id } })
  if (!original) throw new Error('Planning item not found')

  const created = await prisma.planningItem.create({
    data: {
      workspaceId: original.workspaceId,
      documentId: original.documentId,
      week: original.week,
      plannedDate: original.plannedDate,
      platform: original.platform,
      contentType: original.contentType,
      topic: original.topic,
      goal: original.goal,
      contentPillar: original.contentPillar,
      campaign: original.campaign,
      cta: original.cta,
      status: original.status,
      notes: original.notes,
      contentId: null,
    },
  })

  revalidatePath('/planning')
  return mapPlanningItem(created)
}
