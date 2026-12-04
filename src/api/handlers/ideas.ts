import { prisma } from '@/lib/prisma'
import type { ApiCtx } from '../context'
import { assertWorkspaceWritable, requireWorkspaceAccessCtx } from '../guards'
import type { Handler } from '../rpc'
import { checkMonthlyPostLimit } from './billing'

export type IdeaStatus = 'unassigned' | 'todo' | 'in_progress' | 'done'
const STATUSES: IdeaStatus[] = ['unassigned', 'todo', 'in_progress', 'done']

export interface IdeaRow {
  id: string
  workspace_id: string
  title: string
  notes: string
  status: IdeaStatus
  platform: string | null
  assignee_id: string | null
  due_date: string | null
  content_id: string | null
  created_by: string | null
  created_at: string
}

export interface IdeaInput {
  title: string
  notes?: string
  status?: IdeaStatus
  platform?: string | null
  assignee_id?: string | null
  due_date?: string | null
}

type Raw = {
  id: string; workspaceId: string; title: string; notes: string; status: string; platform: string | null
  assigneeId: string | null; dueDate: Date | null; contentId: string | null; createdBy: string | null; createdAt: Date
}

function mapIdea(i: Raw): IdeaRow {
  return {
    id: i.id,
    workspace_id: i.workspaceId,
    title: i.title,
    notes: i.notes,
    status: (STATUSES as string[]).includes(i.status) ? (i.status as IdeaStatus) : 'unassigned',
    platform: i.platform,
    assignee_id: i.assigneeId,
    due_date: i.dueDate ? i.dueDate.toISOString() : null,
    content_id: i.contentId,
    created_by: i.createdBy,
    created_at: i.createdAt.toISOString(),
  }
}

function checkStatus(status: string | undefined) {
  if (status !== undefined && !(STATUSES as string[]).includes(status)) throw new Error('Invalid status')
}

async function assertMember(workspaceId: string, userId: string | null | undefined) {
  if (!userId) return
  const m = await prisma.workspaceMember.findFirst({
    where: { workspaceId, userId, acceptedAt: { not: null } },
    select: { id: true },
  })
  const ws = await prisma.workspace.findUnique({ where: { id: workspaceId }, select: { ownerId: true } })
  if (!m && ws?.ownerId !== userId) throw new Error('Assignee must be a workspace member')
}

export async function listIdeas(ctx: ApiCtx | null, workspaceId: string): Promise<IdeaRow[]> {
  await requireWorkspaceAccessCtx(ctx, workspaceId)
  const rows = await prisma.idea.findMany({ take: 2000,
    where: { workspaceId, deletedAt: null },
    orderBy: { createdAt: 'desc' },
  })
  return rows.map(mapIdea)
}

export async function createIdea(ctx: ApiCtx | null, workspaceId: string, input: IdeaInput): Promise<IdeaRow> {
  const { user } = await requireWorkspaceAccessCtx(ctx, workspaceId)
  await assertWorkspaceWritable(ctx, workspaceId)
  const title = (input.title ?? '').trim()
  if (!title) throw new Error('Title is required')
  checkStatus(input.status)
  await assertMember(workspaceId, input.assignee_id)
  const created = await prisma.idea.create({
    data: {
      workspaceId,
      title: title.slice(0, 200),
      notes: (input.notes ?? '').trim().slice(0, 4000),
      status: input.status ?? 'unassigned',
      platform: input.platform || null,
      assigneeId: input.assignee_id || null,
      dueDate: input.due_date || null,
      createdBy: user.id,
    },
  })
  return mapIdea(created)
}

export async function updateIdea(ctx: ApiCtx | null, id: string, input: Partial<IdeaInput>): Promise<IdeaRow> {
  const idea = await prisma.idea.findFirst({ where: { id, deletedAt: null } })
  if (!idea) throw new Error('Idea not found')
  await requireWorkspaceAccessCtx(ctx, idea.workspaceId)
  await assertWorkspaceWritable(ctx, idea.workspaceId)
  checkStatus(input.status)
  if (input.assignee_id !== undefined) await assertMember(idea.workspaceId, input.assignee_id)
  const data: Record<string, unknown> = {}
  if (input.title !== undefined) {
    const t = input.title.trim()
    if (!t) throw new Error('Title is required')
    data.title = t.slice(0, 200)
  }
  if (input.notes !== undefined) data.notes = input.notes.trim().slice(0, 4000)
  if (input.status !== undefined) data.status = input.status
  if (input.platform !== undefined) data.platform = input.platform || null
  if (input.assignee_id !== undefined) data.assigneeId = input.assignee_id || null
  if (input.due_date !== undefined) data.dueDate = input.due_date || null
  if (Object.keys(data).length === 0) return mapIdea(idea)
  const updated = await prisma.idea.update({ where: { id }, data })
  return mapIdea(updated)
}

/** Soft delete only: data is never hard-deleted. */
export async function deleteIdea(ctx: ApiCtx | null, id: string): Promise<null> {
  const idea = await prisma.idea.findFirst({ where: { id, deletedAt: null } })
  if (!idea) throw new Error('Idea not found')
  await requireWorkspaceAccessCtx(ctx, idea.workspaceId)
  await assertWorkspaceWritable(ctx, idea.workspaceId)
  await prisma.idea.update({ where: { id }, data: { deletedAt: new Date() } })
  return null
}

/** Creates a draft post from the idea and links it. Returns the new content id. */
export async function ideaToPost(ctx: ApiCtx | null, id: string): Promise<{ content_id: string }> {
  const idea = await prisma.idea.findFirst({ where: { id, deletedAt: null } })
  if (!idea) throw new Error('Idea not found')
  await requireWorkspaceAccessCtx(ctx, idea.workspaceId)
  await assertWorkspaceWritable(ctx, idea.workspaceId)
  if (idea.contentId) return { content_id: idea.contentId }
  const limit = await checkMonthlyPostLimit(ctx, idea.workspaceId)
  if (!limit.allowed) {
    throw new Error(`You've reached the monthly limit of ${limit.limit} posts on the Free plan. Upgrade to Pro for unlimited posts.`)
  }
  const platforms = idea.platform ? [idea.platform] : []
  const content = await prisma.content.create({
    data: {
      workspaceId: idea.workspaceId,
      title: idea.title,
      caption: idea.notes,
      platform: platforms[0] ?? '',
      platforms,
      status: 'draft',
      mediaUrls: [],
      plannedAt: idea.dueDate && idea.dueDate.getTime() > Date.now() ? idea.dueDate : null,
    },
    select: { id: true },
  })
  await prisma.idea.update({
    where: { id },
    data: { contentId: content.id, status: idea.status === 'done' ? 'done' : 'in_progress' },
  })
  return { content_id: content.id }
}

export const ideasHandlers: Record<string, Handler> = {
  listIdeas: listIdeas as unknown as Handler,
  createIdea: createIdea as unknown as Handler,
  updateIdea: updateIdea as unknown as Handler,
  deleteIdea: deleteIdea as unknown as Handler,
  ideaToPost: ideaToPost as unknown as Handler,
}
