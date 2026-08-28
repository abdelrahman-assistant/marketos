'use server'

import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'
import { requireUser, requireWorkspaceAccess } from '@/lib/actions/auth'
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

export async function listTasks(workspaceId: string): Promise<TaskWithAssignee[]> {
  await requireWorkspaceAccess(workspaceId)

  const tasks = await prisma.task.findMany({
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

export async function getTask(id: string): Promise<TaskRow | null> {
  const { user } = await requireUser()

  const task = await prisma.task.findFirst({
    where: { id, deletedAt: null },
    select: TASK_SELECT,
  })
  if (!task) return null
  await requireWorkspaceAccess(task.workspaceId)
  return mapTask(task)
}

export async function createTask(workspaceId: string, input: TaskInput): Promise<TaskRow> {
  const { user, role } = await requireWorkspaceAccess(workspaceId)
  if (!hasPermission(role, 'tasks:create')) throw new Error('Forbidden')

  const title = input.title.trim()
  if (!title) throw new Error('Title is required')

  await assertAssigneeIsMember(workspaceId, input.assignee_id)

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

  revalidatePath('/dashboard')
  return mapTask(created)
}

export async function updateTask(id: string, input: Partial<TaskInput>): Promise<TaskRow> {
  const { user } = await requireUser()

  const task = await prisma.task.findFirst({
    where: { id, deletedAt: null },
    select: TASK_SELECT,
  })
  if (!task) throw new Error('Task not found')

  const { role: workspaceRole } = await requireWorkspaceAccess(task.workspaceId)

  const isManager = hasPermission(workspaceRole, 'tasks:update:any')
  const isAssigned = task.assignedToId === user.id
  if (!isManager && !isAssigned) throw new Error('Forbidden')

  if (input.assignee_id !== undefined && !isManager) {
    throw new Error('Only managers can reassign tasks')
  }

  if (input.assignee_id !== undefined) {
    await assertAssigneeIsMember(task.workspaceId, input.assignee_id)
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
  revalidatePath('/dashboard')
  return mapTask(updated)
}

export async function deleteTask(id: string): Promise<void> {
  const { user } = await requireUser()

  const task = await prisma.task.findFirst({
    where: { id, deletedAt: null },
    select: { workspaceId: true },
  })
  if (!task) throw new Error('Task not found')

  const { role } = await requireWorkspaceAccess(task.workspaceId)
  if (!hasPermission(role, 'tasks:update:any')) throw new Error('Forbidden')

  await prisma.task.update({ where: { id }, data: { deletedAt: new Date() } })
  revalidatePath('/dashboard')
}

async function assertAssigneeIsMember(workspaceId: string, assigneeId: string | null | undefined) {
  if (!assigneeId) return
  await requireUser()
  const member = await prisma.workspaceMember.findFirst({
    where: { workspaceId, userId: assigneeId, acceptedAt: { not: null } },
    select: { id: true },
  })
  if (!member) throw new Error('Assignee must be a member of this workspace')
}
