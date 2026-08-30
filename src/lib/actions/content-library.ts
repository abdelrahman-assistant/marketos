'use server'

import { revalidatePath } from 'next/cache'
import { requireWorkspaceAccess } from '@/lib/actions/auth'
import { prisma } from '@/lib/prisma'
import { mapContentItem } from '@/lib/mappers'
import {
  isContentItemStatus,
  isContentItemType,
  type ContentItem,
  type ContentItemStatus,
  type ContentItemType,
} from '@/types'

function libPath(workspaceId: string) {
  return `/workspace/${workspaceId}/library`
}

function sortByUpdatedDesc(items: ContentItem[]): ContentItem[] {
  return items.sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())
}

function mapLegacyStatus(status: string): ContentItemStatus {
  if (status === 'ready' || status === 'approved' || status === 'published') return 'published'
  return 'draft'
}

export interface ListContentItemsOptions {
  /** Restrict to a single type. Defaults to 'all'. */
  type?: ContentItemType | 'all'
  /**
   * Surface existing social posts (Content rows) in the library as read-only
   * rows of type 'post'. Defaults to true — only joined, never migrated.
   */
  includeLegacyPosts?: boolean
}

export async function listContentItems(workspaceId: string, options: ListContentItemsOptions = {}) {
  await requireWorkspaceAccess(workspaceId)

  const { type = 'all', includeLegacyPosts = true } = options

  const items = await prisma.contentItem.findMany({
    where: {
      workspaceId,
      deletedAt: null,
      ...(type !== 'all' ? { type } : {}),
    },
    orderBy: { updatedAt: 'desc' },
  })

  const library = items.map(mapContentItem)

  let legacy: ContentItem[] = []
  if (includeLegacyPosts && (type === 'all' || type === 'post')) {
    const posts = await prisma.content.findMany({
      where: { workspaceId, deletedAt: null },
      orderBy: { updatedAt: 'desc' },
      select: { id: true, title: true, caption: true, status: true, createdAt: true, updatedAt: true },
    })
    legacy = posts.map((p) => ({
      id: `legacy:${p.id}`,
      workspace_id: workspaceId,
      title: p.title || p.caption || 'بدون عنوان',
      type: 'post' as const,
      description: p.caption || null,
      status: mapLegacyStatus(p.status),
      created_by_id: null,
      created_at: p.createdAt.toISOString(),
      updated_at: p.updatedAt.toISOString(),
      deleted_at: null,
      source: 'legacy_post' as const,
      legacy_id: p.id,
    }))
  }

  return sortByUpdatedDesc([...library, ...legacy])
}

export async function getContentItem(id: string) {
  const item = await prisma.contentItem.findFirst({ where: { id, deletedAt: null } })
  if (!item) throw new Error('محتوى غير موجود')
  await requireWorkspaceAccess(item.workspaceId)
  return mapContentItem(item)
}

export interface CreateContentItemData {
  title: string
  type: ContentItemType
  description?: string | null
  status?: ContentItemStatus
}

export async function createContentItem(workspaceId: string, data: CreateContentItemData) {
  const { user } = await requireWorkspaceAccess(workspaceId, 'manager')

  if (!isContentItemType(data.type)) throw new Error('نوع المحتوى غير صالح')
  const title = data.title?.trim()
  if (!title) throw new Error('العنوان مطلوب')

  const status = isContentItemStatus(data.status) ? data.status : 'draft'
  const description = typeof data.description === 'string' ? data.description.trim() : null

  const created = await prisma.contentItem.create({
    data: {
      workspaceId,
      title,
      type: data.type,
      description: description || null,
      status,
      createdById: user.id,
    },
  })

  revalidatePath(libPath(workspaceId))
  return mapContentItem(created)
}

export interface UpdateContentItemData {
  title?: string
  description?: string | null
  status?: ContentItemStatus
  type?: ContentItemType
}

export async function updateContentItem(id: string, updates: UpdateContentItemData) {
  const item = await prisma.contentItem.findFirst({ where: { id, deletedAt: null } })
  if (!item) throw new Error('محتوى غير موجود')
  await requireWorkspaceAccess(item.workspaceId, 'manager')

  const data: Record<string, unknown> = { updatedAt: new Date() }

  if (updates.title !== undefined) {
    const title = updates.title.trim()
    if (!title) throw new Error('العنوان مطلوب')
    data.title = title
  }
  if (updates.description !== undefined) {
    data.description = updates.description?.trim() || null
  }
  if (updates.status !== undefined) {
    if (!isContentItemStatus(updates.status)) throw new Error('حالة المحتوى غير صالحة')
    data.status = updates.status
  }
  if (updates.type !== undefined) {
    if (!isContentItemType(updates.type)) throw new Error('نوع المحتوى غير صالح')
    data.type = updates.type
  }

  const updated = await prisma.contentItem.update({ where: { id }, data })
  revalidatePath(libPath(item.workspaceId))
  return mapContentItem(updated)
}

export async function deleteContentItem(id: string) {
  const item = await prisma.contentItem.findFirst({
    where: { id, deletedAt: null },
    select: { id: true, workspaceId: true },
  })
  if (!item) throw new Error('محتوى غير موجود')
  await requireWorkspaceAccess(item.workspaceId, 'manager')

  await prisma.contentItem.update({
    where: { id },
    data: { deletedAt: new Date(), updatedAt: new Date() },
  })
  revalidatePath(libPath(item.workspaceId))
}