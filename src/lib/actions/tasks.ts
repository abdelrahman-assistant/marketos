'use server'

import { revalidatePath } from 'next/cache'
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

const TASK_FIELDS =
  'id, workspace_id, title, description, status, due_date, assignee_id, created_by, created_at, updated_at, deleted_at'

export async function listTasks(workspaceId: string): Promise<TaskWithAssignee[]> {
  await requireWorkspaceAccess(workspaceId)
  const { supabase } = await requireUser()

  const { data: tasks, error } = await supabase
    .from('tasks')
    .select(TASK_FIELDS)
    .eq('workspace_id', workspaceId)
    .is('deleted_at', null)
    .order('due_date', { ascending: true, nullsFirst: false })
    .order('created_at', { ascending: false })

  if (error) throw new Error(error.message)

  const rows = (tasks as TaskRow[] | null) || []
  const assigneeIds = [...new Set(rows.map((t) => t.assignee_id).filter(Boolean))] as string[]

  const profileMap = new Map<string, { display_name: string | null; avatar_url: string | null }>()
  if (assigneeIds.length > 0) {
    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, display_name, avatar_url')
      .in('id', assigneeIds)
    for (const profile of profiles || []) {
      profileMap.set(profile.id, {
        display_name: profile.display_name,
        avatar_url: profile.avatar_url,
      })
    }
  }

  return rows.map((task) => {
    const assignee = task.assignee_id ? profileMap.get(task.assignee_id) : undefined
    return {
      ...task,
      assignee_name: assignee?.display_name || null,
      assignee_avatar: assignee?.avatar_url || null,
    }
  })
}

export async function getTask(id: string): Promise<TaskRow | null> {
  const { supabase } = await requireUser()

  const { data: task } = await supabase
    .from('tasks')
    .select(TASK_FIELDS)
    .eq('id', id)
    .is('deleted_at', null)
    .single()

  if (!task) return null
  await requireWorkspaceAccess(task.workspace_id)
  return task as TaskRow
}

export async function createTask(workspaceId: string, input: TaskInput): Promise<TaskRow> {
  const { supabase, user, role } = await requireWorkspaceAccess(workspaceId)
  if (!hasPermission(role, 'tasks:create')) throw new Error('Forbidden')

  const title = input.title.trim()
  if (!title) throw new Error('Title is required')

  await assertAssigneeIsMember(workspaceId, input.assignee_id)

  if (input.due_date) assertNotPast(input.due_date, 'due date')

  const { data, error } = await supabase
    .from('tasks')
    .insert({
      workspace_id: workspaceId,
      title,
      description: input.description?.trim() ?? '',
      status: input.status ?? 'todo',
      due_date: input.due_date || null,
      assignee_id: input.assignee_id || null,
      created_by: user.id,
    })
    .select(TASK_FIELDS)
    .single()

  if (error || !data) throw new Error(error?.message || 'Failed to create task')
  revalidatePath('/dashboard')
  return data as TaskRow
}

export async function updateTask(id: string, input: Partial<TaskInput>): Promise<TaskRow> {
  const { supabase, user } = await requireUser()

  const { data: task } = await supabase
    .from('tasks')
    .select(TASK_FIELDS)
    .eq('id', id)
    .is('deleted_at', null)
    .single()

  if (!task) throw new Error('Task not found')

  const { role: workspaceRole } = await requireWorkspaceAccess(task.workspace_id)

  const isManager = hasPermission(workspaceRole, 'tasks:update:any')
  const isAssigned = task.assignee_id === user.id
  if (!isManager && !isAssigned) throw new Error('Forbidden')

  if (input.assignee_id !== undefined && !isManager) {
    throw new Error('Only managers can reassign tasks')
  }

  if (input.assignee_id !== undefined) {
    await assertAssigneeIsMember(task.workspace_id, input.assignee_id)
  }

  const updates: Record<string, unknown> = {}
  if (input.title !== undefined) updates.title = input.title.trim()
  if (input.description !== undefined) updates.description = input.description.trim()
  if (input.status !== undefined) updates.status = input.status
  if (input.due_date !== undefined) {
    if (input.due_date !== null) assertNotPast(input.due_date, 'due date')
    updates.due_date = input.due_date || null
  }
  if (input.assignee_id !== undefined) updates.assignee_id = input.assignee_id || null

  if (Object.keys(updates).length === 0) return task as TaskRow

  if (updates.title === '') throw new Error('Title is required')

  const { data, error } = await supabase
    .from('tasks')
    .update(updates)
    .eq('id', id)
    .select(TASK_FIELDS)
    .single()

  if (error || !data) throw new Error(error?.message || 'Failed to update task')
  revalidatePath('/dashboard')
  return data as TaskRow
}

export async function deleteTask(id: string): Promise<void> {
  const { supabase } = await requireUser()

  const { data: task } = await supabase
    .from('tasks')
    .select('workspace_id')
    .eq('id', id)
    .is('deleted_at', null)
    .single()

  if (!task) throw new Error('Task not found')

  const { role } = await requireWorkspaceAccess(task.workspace_id)
  if (!hasPermission(role, 'tasks:update:any')) throw new Error('Forbidden')

  const { error } = await supabase.from('tasks').update({ deleted_at: new Date().toISOString() }).eq('id', id)

  if (error) throw new Error(error.message)
  revalidatePath('/dashboard')
}

async function assertAssigneeIsMember(workspaceId: string, assigneeId: string | null | undefined) {
  if (!assigneeId) return
  const { supabase } = await requireUser()
  const { data: member } = await supabase
    .from('workspace_members')
    .select('id')
    .eq('workspace_id', workspaceId)
    .eq('user_id', assigneeId)
    .not('accepted_at', 'is', null)
    .maybeSingle()
  if (!member) throw new Error('Assignee must be a member of this workspace')
}
