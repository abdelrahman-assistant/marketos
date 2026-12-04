import { randomBytes } from 'crypto'
import { prisma } from '@/lib/prisma'
import { mapPlanningDocument as toPlanningDocument, mapPlanningItem as toPlanningItem, mapPlanningShare as toPlanningShare } from '@/lib/mappers'
import { PLANNING_TEMPLATES } from '@/lib/planning-templates'
import type { PlanningDocument, PlanningItem, PlanningShare } from '@/types'

function generatePublicId(): string {
  // 128-bit random, URL-safe (unguessable)
  return randomBytes(16).toString('base64url')
}


import type { ApiCtx } from '../context'
import { requireUserCtx, requireWorkspaceAccessCtx, requireWorkspaceOwnerCtx } from '../guards'
import type { Handler } from '../rpc'
async function assertDocumentOwner(ctx: ApiCtx | null, documentId: string): Promise<string> {
  const doc = await prisma.planningDocument.findUnique({
    where: { id: documentId },
    select: { workspaceId: true },
  })
  if (!doc) throw new Error('Planning document not found')
  await requireWorkspaceOwnerCtx(ctx, doc.workspaceId)
  return doc.workspaceId
}

export interface PlanningDocumentWithCount extends PlanningDocument {
  posts_count: number
}

export async function listPlanningDocuments(ctx: ApiCtx | null, workspaceId: string): Promise<PlanningDocumentWithCount[]> {
  await requireWorkspaceAccessCtx(ctx, workspaceId)

  const docs = await prisma.planningDocument.findMany({ take: 1000,
    where: { workspaceId, deletedAt: null },
    orderBy: { updatedAt: 'desc' },
    include: { _count: { select: { items: true } } },
  })

  return docs.map((doc) => ({
    ...toPlanningDocument(doc),
    posts_count: doc._count.items,
  }))
}

export async function getPlanningDocument(ctx: ApiCtx | null, id: string): Promise<PlanningDocument | null> {
  const doc = await prisma.planningDocument.findUnique({ where: { id } })
  if (!doc || doc.deletedAt) return null

  await requireWorkspaceAccessCtx(ctx, doc.workspaceId)
  return toPlanningDocument(doc)
}

export interface CreatePlanningDocumentData {
  name: string
  brand?: string
  month?: number | null
  year?: number | null
  description?: string
  color?: string
  template?: string
}

export async function createPlanningDocument(ctx: ApiCtx | null, 
  workspaceId: string,
  data: CreatePlanningDocumentData,
): Promise<PlanningDocument> {
  await requireWorkspaceOwnerCtx(ctx, workspaceId)
  const { user } = requireUserCtx(ctx)

  const name = data.name?.trim() || 'Untitled plan'
  const templateId = data.template || 'blank'
  const template = PLANNING_TEMPLATES.find((t) => t.id === templateId)

  const ownerName = user.displayName || user.email || 'Owner'

  const inserted = await prisma.planningDocument.create({
    data: {
      workspaceId,
      name,
      brand: data.brand?.trim() ?? '',
      month: data.month ?? null,
      year: data.year ?? null,
      description: data.description?.trim() ?? '',
      color: data.color || template?.color || '#7C3AED',
      template: templateId,
      status: 'draft',
      ownerName,
    },
  })

  if (template && template.rows.length > 0) {
    await prisma.planningItem.createMany({
      data: template.rows.map((row) => ({
        workspaceId,
        documentId: inserted.id,
        week: row.week,
        platform: row.platform,
        contentType: row.content_type,
        topic: row.topic,
        goal: row.goal,
        contentPillar: row.content_pillar,
        campaign: row.campaign ?? null,
        cta: row.cta ?? null,
        status: row.status,
        notes: row.notes ?? null,
        contentId: null,
      })),
    })
  }
  return toPlanningDocument(inserted)
}

export async function duplicatePlanningDocument(ctx: ApiCtx | null, id: string): Promise<PlanningDocument> {
  requireUserCtx(ctx)
  const workspaceId = await assertDocumentOwner(ctx, id)

  const doc = await prisma.planningDocument.findUnique({ where: { id } })
  if (!doc) throw new Error('Planning document not found')

  const items = await prisma.planningItem.findMany({
    where: { documentId: id, deletedAt: null },
  })

  const copy = await prisma.planningDocument.create({
    data: {
      workspaceId,
      name: `${doc.name} (copy)`,
      brand: doc.brand,
      month: doc.month,
      year: doc.year,
      description: doc.description,
      color: doc.color,
      template: doc.template,
      status: 'draft',
      ownerName: doc.ownerName,
    },
  })

  if (items.length > 0) {
    await prisma.planningItem.createMany({
      data: items.map((item) => ({
        workspaceId,
        documentId: copy.id,
        week: item.week,
        plannedDate: item.plannedDate,
        platform: item.platform,
        contentType: item.contentType,
        topic: item.topic,
        goal: item.goal,
        contentPillar: item.contentPillar,
        campaign: item.campaign ?? null,
        cta: item.cta ?? null,
        status: item.status,
        notes: item.notes ?? null,
        contentId: null,
      })),
    })
  }
  return toPlanningDocument(copy)
}

export async function renamePlanningDocument(ctx: ApiCtx | null, id: string, name: string) {
  await assertDocumentOwner(ctx, id)

  await prisma.planningDocument.update({
    where: { id },
    data: { name: name.trim() || 'Untitled plan', updatedAt: new Date() },
  })
}

export async function deletePlanningDocument(ctx: ApiCtx | null, id: string) {
  await assertDocumentOwner(ctx, id)

  const now = new Date()
  await prisma.planningDocument.update({ where: { id }, data: { deletedAt: now } })
  await prisma.planningItem.updateMany({ where: { documentId: id }, data: { deletedAt: now } })
}

// ========== Share Actions (per document) ==========

export async function createPlanningShare(ctx: ApiCtx | null, documentId: string): Promise<PlanningShare> {
  await assertDocumentOwner(ctx, documentId)
  const { user } = requireUserCtx(ctx)

  const existing = await prisma.planningShare.findFirst({
    where: { documentId, revokedAt: null },
  })
  if (existing) return toPlanningShare(existing)

  let publicId = generatePublicId()
  for (let attempt = 0; attempt < 5; attempt++) {
    const clash = await prisma.planningShare.findFirst({ where: { publicId } })
    if (!clash) break
    publicId = generatePublicId()
  }

  const data = await prisma.planningShare.create({
    data: { documentId, publicId, createdBy: user.id },
  })
  return toPlanningShare(data)
}

export async function getPlanningShare(ctx: ApiCtx | null, documentId: string): Promise<PlanningShare | null> {
  await assertDocumentOwner(ctx, documentId)
  requireUserCtx(ctx)

  const share = await prisma.planningShare.findFirst({
    where: { documentId, revokedAt: null },
  })
  return share ? toPlanningShare(share) : null
}

export async function revokePlanningShare(ctx: ApiCtx | null, shareId: string) {
  requireUserCtx(ctx)

  const share = await prisma.planningShare.findUnique({
    where: { id: shareId },
    select: { documentId: true },
  })
  if (!share) throw new Error('Share not found')
  await assertDocumentOwner(ctx, share.documentId)

  await prisma.planningShare.update({
    where: { id: shareId },
    data: { revokedAt: new Date() },
  })
}

// ========== Public Share Actions ==========

export interface PublicPlanningData {
  document: PlanningDocument
  workspace: {
    name: string
    logo_url: string | null
    brand_name: string | null
  }
}

export async function getPublicPlanning(publicId: string): Promise<PublicPlanningData | null> {
  const share = await prisma.planningShare.findFirst({ where: { publicId } })
  if (!share || share.revokedAt) return null

  const document = await prisma.planningDocument.findFirst({
    where: { id: share.documentId, deletedAt: null },
  })
  if (!document) return null

  const workspace = await prisma.workspace.findUnique({
    where: { id: document.workspaceId },
    select: { name: true, logoUrl: true },
  })

  return {
    document: toPlanningDocument(document),
    workspace: {
      name: workspace?.name ?? 'Planning',
      logo_url: workspace?.logoUrl ?? null,
      brand_name: null,
    },
  }
}

export async function getPublicPlanningItems(publicId: string): Promise<PlanningItem[]> {
  const share = await prisma.planningShare.findFirst({ where: { publicId: String(publicId ?? '') } })
  if (!share || share.revokedAt) return []
  const documentId = share.documentId
  const items = await prisma.planningItem.findMany({
    where: { documentId, deletedAt: null },
    orderBy: [{ plannedDate: { sort: 'asc', nulls: 'last' } }, { createdAt: 'desc' }],
  })
  return items.map(toPlanningItem)
}

export async function getPublicWorkspaceBrand(slug: string) {
  const link = await prisma.sharedLink.findFirst({
    where: { slug: String(slug ?? ''), isActive: true },
    select: { workspaceId: true },
  })
  if (!link) return { brand_name: 'Workspace', logo_url: null }
  const workspaceId = link.workspaceId
  const strategy = await prisma.strategy.findFirst({
    where: { workspaceId },
    select: { brandName: true, logoUrl: true },
  })

  const workspace = await prisma.workspace.findUnique({
    where: { id: workspaceId },
    select: { name: true, logoUrl: true },
  })

  return {
    brand_name: strategy?.brandName ?? workspace?.name ?? 'Workspace',
    logo_url: strategy?.logoUrl ?? workspace?.logoUrl ?? null,
  }
}

export const planningDocumentsHandlers: Record<string, Handler> = {
  listPlanningDocuments: listPlanningDocuments as unknown as Handler,
  getPlanningDocument: getPlanningDocument as unknown as Handler,
  createPlanningDocument: createPlanningDocument as unknown as Handler,
  duplicatePlanningDocument: duplicatePlanningDocument as unknown as Handler,
  renamePlanningDocument: renamePlanningDocument as unknown as Handler,
  deletePlanningDocument: deletePlanningDocument as unknown as Handler,
  createPlanningShare: createPlanningShare as unknown as Handler,
  getPlanningShare: getPlanningShare as unknown as Handler,
  revokePlanningShare: revokePlanningShare as unknown as Handler,
  getPublicPlanning: ((_ctx: ApiCtx | null, ...a: unknown[]) => ((getPublicPlanning) as unknown as (...x: unknown[]) => Promise<unknown>)(...a)) as Handler,
  getPublicPlanningItems: ((_ctx: ApiCtx | null, ...a: unknown[]) => ((getPublicPlanningItems) as unknown as (...x: unknown[]) => Promise<unknown>)(...a)) as Handler,
  getPublicWorkspaceBrand: ((_ctx: ApiCtx | null, ...a: unknown[]) => ((getPublicWorkspaceBrand) as unknown as (...x: unknown[]) => Promise<unknown>)(...a)) as Handler,
}
