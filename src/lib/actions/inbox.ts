'use server'

import { rpc } from '@/lib/api-client'
import type * as H from '@/api/handlers/inbox'
export type { InboxState, InboxEntry } from '@/api/handlers/inbox'
type R<F> = F extends (...a: never[]) => Promise<infer T> ? T : never

export async function getInbox(workspaceId: string, opts?: { refresh?: boolean }): Promise<R<typeof H.getInbox>> {
  return rpc<R<typeof H.getInbox>>('inbox', 'getInbox', workspaceId, opts)
}
export async function assignInboxItem(workspaceId: string, id: string, userId: string | null) {
  return rpc<R<typeof H.assignInboxItem>>('inbox', 'assignInboxItem', workspaceId, id, userId)
}
export async function setInboxStatus(workspaceId: string, id: string, status: 'open' | 'done') {
  return rpc<R<typeof H.setInboxStatus>>('inbox', 'setInboxStatus', workspaceId, id, status)
}
export async function replyInboxItem(workspaceId: string, id: string, text: string) {
  return rpc<R<typeof H.replyInboxItem>>('inbox', 'replyInboxItem', workspaceId, id, text)
}
export async function hideInboxItem(workspaceId: string, id: string, hidden: boolean) {
  return rpc<R<typeof H.hideInboxItem>>('inbox', 'hideInboxItem', workspaceId, id, hidden)
}
