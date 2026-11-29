import { cookies } from 'next/headers'
import { rpc } from '@/lib/api-client'
import { mapWorkspace } from '@/lib/mappers'
import { getCurrentUser } from '@/lib/auth'
import type { Workspace } from '@/types'

const ACTIVE_WORKSPACE_COOKIE = 'active_workspace'

async function loadActive() {
  const user = await getCurrentUser()
  if (!user) return null
  const activeId = (await cookies()).get(ACTIVE_WORKSPACE_COOKIE)?.value ?? null
  return rpc<Parameters<typeof mapWorkspace>[0] | null>('app', 'activeWorkspace', activeId)
}

export async function getUserWorkspaceId(): Promise<string | null> {
  const ws = await loadActive()
  return ws?.id ?? null
}

export async function getWorkspace(): Promise<Workspace | null> {
  const ws = await loadActive()
  return ws ? mapWorkspace(revive(ws)) : null
}

function revive<T>(ws: T): T {
  const o = { ...(ws as Record<string, unknown>) }
  for (const k of Object.keys(o)) {
    if (/At$/.test(k) && typeof o[k] === 'string') o[k] = new Date(o[k] as string)
  }
  return o as T
}
