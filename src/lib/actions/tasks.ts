'use server'

import { revalidatePath } from 'next/cache'
import { rpc } from '@/lib/api-client'
import { safe, type ActionResult } from '@/lib/action-result'
import type * as H from '@/api/handlers/tasks'

import type { TaskRow, TaskWithAssignee, TaskInput } from '@/api/handlers/tasks'
export type { TaskStatus, TaskRow, TaskWithAssignee, TaskInput } from '@/api/handlers/tasks'
type R<F> = F extends (...a: never[]) => Promise<infer T> ? T : never

export async function listTasks(workspaceId: string): Promise<ActionResult<TaskWithAssignee[]>> {
  return safe(() => rpc<R<typeof H.listTasks>>('tasks', 'listTasks', workspaceId))
}

export async function getTask(id: string): Promise<ActionResult<TaskRow | null>> {
  return safe(() => rpc<R<typeof H.getTask>>('tasks', 'getTask', id))
}

export async function createTask(workspaceId: string, input: TaskInput): Promise<ActionResult<TaskRow>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.createTask>>('tasks', 'createTask', workspaceId, input)
    revalidatePath('/dashboard')
    return result
  })
}

export async function updateTask(id: string, input: Partial<TaskInput>): Promise<ActionResult<TaskRow>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.updateTask>>('tasks', 'updateTask', id, input)
    revalidatePath('/dashboard')
    return result
  })
}

export async function deleteTask(id: string): Promise<ActionResult<null>> {
  return safe(async () => {
    await rpc<R<typeof H.deleteTask>>('tasks', 'deleteTask', id)
    revalidatePath('/dashboard')
    return null
  })
}

