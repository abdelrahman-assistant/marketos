
import { prisma } from '@/lib/prisma'
import { hasPermission } from '@/lib/permissions'
import { assertNotPast } from '@/lib/calendar/validation'

export type TaskStatus = 'todo' | 'in_progress' | 'done'

export interface TaskRow {
  id: string
  workspace_id: string
  title: string
  description: string
  status: TaskStatus
  due_date: string | null
  assignee_id: string | null
  created_by: string | null
  created_at: string
  updated_at: string
  deleted_at: string | null
}

export interface TaskWithAssignee extends TaskRow {
  assignee_name: string | null
  assignee_avatar: string | null
}

export interface TaskInput {
  title: string
  description?: string
  status?: TaskStatus
  due_date?: string | null
  assignee_id?: string | null
}

const TASK_SELECT = {
  id: true,
  workspaceId: true,
  title: true,
  description: true,
  status: true,
  dueDate: true,
  assignedToId: true,
  authorId: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true,
} as const

function mapTask(t: {
  id: string
  workspaceId: string
  title: string
  description: string | null
  status: string
  dueDate: Date | null
  assignedToId: string | null
  authorId: string | null
  createdAt: Date
  updatedAt: Date
  deletedAt: Date | null
}): TaskRow {
  return {
    id: t.id,
    workspace_id: t.workspaceId,
    title: t.title,
    description: t.description ?? '',
    status: t.status as TaskStatus,
    due_date: t.dueDate ? t.dueDate.toISOString() : null,
    assignee_id: t.assignedToId,
    created_by: t.authorId,
    created_at: t.createdAt.toISOString(),
    updated_at: t.updatedAt.toISOString(),
    deleted_at: t.deletedAt ? t.deletedAt.toISOString() : null,
  }
}


import type { ApiCtx } from '../context'
import { assertWorkspaceWritable, requireUserCtx, requireWorkspaceAccessCtx } from '../guards'
import type { Handler } from '../rpc'
export async function listTasks(ctx: ApiCtx | null, workspaceId: string): Promise<TaskWithAssignee[]> {
  await requireWorkspaceAccessCtx(ctx, workspaceId)

  const tasks = await prisma.task.findMany({ take: 2000,
    where: { workspaceId, deletedAt: null },
    orderBy: [{ dueDate: 'asc' }, { createdAt: 'desc' }],
    select: TASK_SELECT,
  })

  const assigneeIds = [...new Set(tasks.map((t) => t.assignedToId).filter(Boolean))] as string[]

  const profileMap = new Map<string, { display_name: string | null; avatar_url: string | null }>()
  if (assigneeIds.length > 0) {
    const profiles = await prisma.profile.findMany({
      where: { userId: { in: assigneeIds } },
      select: { userId: true, displayName: true, avatarUrl: true },
    })
    for (const profile of profiles) {
      profileMap.set(profile.userId, {
        display_name: profile.displayName,
        avatar_url: profile.avatarUrl,
      })
    }
  }

  return tasks.map((task) => {
    const assignee = task.assignedToId ? profileMap.get(task.assignedToId) : undefined
    return {
      ...mapTask(task),
      assignee_name: assignee?.display_name || null,
      assignee_avatar: assignee?.avatar_url || null,
    }
  })
}

export async function getTask(ctx: ApiCtx | null, id: string): Promise<TaskRow | null> {
  requireUserCtx(ctx)

  const task = await prisma.task.findFirst({
    where: { id, deletedAt: null },
    select: TASK_SELECT,
  })
  if (!task) return null
  await requireWorkspaceAccessCtx(ctx, task.workspaceId)
  return mapTask(task)
}

export async function createTask(ctx: ApiCtx | null, workspaceId: string, input: TaskInput): Promise<TaskRow> {
  const { user, permissions } = await requireWorkspaceAccessCtx(ctx, workspaceId)
  if (!permissions.includes('team')) throw new Error('Forbidden')
  await assertWorkspaceWritable(ctx, workspaceId)

  const title = input.title.trim()
  if (!title) throw new Error('Title is required')

  await assertAssigneeIsMember(ctx, workspaceId, input.assignee_id)

  if (input.due_date) assertNotPast(input.due_date, 'due date')

  const created = await prisma.task.create({
    data: {
      workspaceId,
      title,
      description: input.description?.trim() ?? '',
      status: input.status ?? 'todo',
      dueDate: input.due_date || null,
      assignedToId: input.assignee_id || null,
      authorId: user.id,
    },
    select: TASK_SELECT,
  })

  // Trigger 7 — task assigned on create (fire-and-forget, never breaks save)
  if (created.assignedToId) {
    notifyTaskAssigned(created.assignedToId, user.id, workspaceId, created.title).catch(() => {})
  }
  return mapTask(created)
}

export async function updateTask(ctx: ApiCtx | null, id: string, input: Partial<TaskInput>): Promise<TaskRow> {
  const { user } = requireUserCtx(ctx)

  const task = await prisma.task.findFirst({
    where: { id, deletedAt: null },
    select: TASK_SELECT,
  })
  if (!task) throw new Error('Task not found')

  const { permissions: workspacePermissions } = await requireWorkspaceAccessCtx(ctx, task.workspaceId)
  await assertWorkspaceWritable(ctx, task.workspaceId)

  const isManager = workspacePermissions.includes('team')
  const isAssigned = task.assignedToId === user.id
  if (!isManager && !isAssigned) throw new Error('Forbidden')

  if (input.assignee_id !== undefined && !isManager) {
    throw new Error('Only managers can reassign tasks')
  }

  if (input.assignee_id !== undefined) {
    await assertAssigneeIsMember(ctx, task.workspaceId, input.assignee_id)
  }

  const updates: Record<string, unknown> = {}
  if (input.title !== undefined) updates.title = input.title.trim()
  if (input.description !== undefined) updates.description = input.description.trim()
  if (input.status !== undefined) updates.status = input.status
  if (input.due_date !== undefined) {
    if (input.due_date !== null) assertNotPast(input.due_date, 'due date')
    updates.dueDate = input.due_date || null
  }
  if (input.assignee_id !== undefined) updates.assignedToId = input.assignee_id || null

  if (Object.keys(updates).length === 0) return mapTask(task)

  if (updates.title === '') throw new Error('Title is required')

  const updated = await prisma.task.update({
    where: { id },
    data: updates,
    select: TASK_SELECT,
  })

  // Trigger 7 — task reassigned (fire-and-forget, never breaks save)
  if (input.assignee_id !== undefined) {
    const nextAssignee = input.assignee_id || null
    if (nextAssignee && nextAssignee !== task.assignedToId) {
      notifyTaskAssigned(nextAssignee, user.id, task.workspaceId, updated.title).catch(() => {})
    }
  }

  // Trigger 8 — task due date changed: notify effective assignee.
  // (Task has no priority column, so due-date is the tracked change.)
  if (input.due_date !== undefined) {
    const prevDue = task.dueDate ? task.dueDate.toISOString().slice(0, 10) : null
    const nextDue = input.due_date ? new Date(input.due_date).toISOString().slice(0, 10) : null
    if (prevDue !== nextDue) {
      const effectiveAssignee =
        input.assignee_id !== undefined ? input.assignee_id || null : updated.assignedToId
      if (effectiveAssignee) {
        notifyTaskUpdated(updated.title, user.id, effectiveAssignee, task.workspaceId).catch(() => {})
      }
    }
  }

  // Trigger 9 — task completed ('done'): notify owner + admins/managers (not the actor)
  if (input.status === 'done' && task.status !== 'done') {
    notifyTaskCompleted(task.workspaceId, updated.title, user.id).catch(() => {})
  }
  return mapTask(updated)
}

export async function deleteTask(ctx: ApiCtx | null, id: string): Promise<void> {
  requireUserCtx(ctx)

  const task = await prisma.task.findFirst({
    where: { id, deletedAt: null },
    select: { workspaceId: true },
  })
  if (!task) throw new Error('Task not found')

  const { permissions } = await requireWorkspaceAccessCtx(ctx, task.workspaceId)
  if (!permissions.includes('team')) throw new Error('Forbidden')
  await assertWorkspaceWritable(ctx, task.workspaceId)

  await prisma.task.update({ where: { id }, data: { deletedAt: new Date() } })
}

export async function assertAssigneeIsMember(ctx: ApiCtx | null, workspaceId: string, assigneeId: string | null | undefined) {
  if (!assigneeId) return
  requireUserCtx(ctx)
  const member = await prisma.workspaceMember.findFirst({
    where: { workspaceId, userId: assigneeId, acceptedAt: { not: null } },
    select: { id: true },
  })
  if (!member) throw new Error('Assignee must be a member of this workspace')
}

// ============================================================
// FCM notification helpers (fire-and-forget; must never throw
// into the main task actions — callers attach .catch(() => {})).
// ============================================================

async function notifyTaskAssigned(
  assigneeId: string,
  actorId: string,
  workspaceId: string,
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
    FCM_MESSAGES.TASK_ASSIGNED(title, assignerName, workspaceName),
    undefined,
    'TASK_ASSIGNED',
    `/workspace/${workspaceId}/tasks`
  )
}

async function notifyTaskUpdated(
  title: string,
  actorId: string,
  assigneeId: string,
  workspaceId: string,
): Promise<void> {
  const { sendFcmToUser, getNotifyName } = await import('@/lib/fcm/send')
  const { FCM_MESSAGES } = await import('@/lib/fcm/messages')
  const updaterName = await getNotifyName(actorId)
  await sendFcmToUser(
    assigneeId,
    FCM_MESSAGES.TASK_UPDATED(title, updaterName),
    undefined,
    'TASK_UPDATED',
    `/workspace/${workspaceId}/tasks`
  )
}

async function notifyTaskCompleted(
  workspaceId: string,
  title: string,
  actorId: string,
): Promise<void> {
  const { sendFcmToUser, getNotifyName, getNotifyWorkspaceName } = await import('@/lib/fcm/send')
  const { FCM_MESSAGES } = await import('@/lib/fcm/messages')
  const [members, ws, completedByName, workspaceName] = await Promise.all([
    prisma.workspaceMember.findMany({
      where: { workspaceId, acceptedAt: { not: null }, role: { in: ['admin', 'manager'] } },
      select: { userId: true },
    }),
    prisma.workspace.findUnique({ where: { id: workspaceId }, select: { ownerId: true } }),
    getNotifyName(actorId),
    getNotifyWorkspaceName(workspaceId),
  ])
  const ids = new Set<string>()
  if (ws?.ownerId && ws.ownerId !== actorId) ids.add(ws.ownerId)
  for (const m of members) {
    if (m.userId && m.userId !== actorId) ids.add(m.userId)
  }
  await Promise.allSettled(
    [...ids].map((id) =>
      sendFcmToUser(
        id,
        FCM_MESSAGES.TASK_COMPLETED(title, completedByName, workspaceName),
        undefined,
        'TASK_COMPLETED',
        `/workspace/${workspaceId}/tasks`
      ),
    ),
  )
}

export const tasksHandlers: Record<string, Handler> = {
  listTasks: listTasks as unknown as Handler,
  getTask: getTask as unknown as Handler,
  createTask: createTask as unknown as Handler,
  updateTask: updateTask as unknown as Handler,
  deleteTask: deleteTask as unknown as Handler,
}
