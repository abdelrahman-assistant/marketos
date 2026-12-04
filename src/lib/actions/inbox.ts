'use server'

import { rpc } from '@/lib/api-client'
import type * as H from '@/api/handlers/inbox'
export type { InboxState, InboxEntry, DmInbox } from '@/api/handlers/inbox'
/** Production server actions hide thrown messages. Return the message instead so the page can show it. */
export type ActionFail = { error: string }
async function guard<T>(f: () => Promise<T>): Promise<T | ActionFail> {
  try { return await f() } catch (e) { return { error: e instanceof Error && e.message ? e.message : 'That did not work. Try again.' } }
}
type R<F> = F extends (...a: never[]) => Promise<infer T> ? T : never

export async function getInbox(workspaceId: string, opts?: { refresh?: boolean }): Promise<R<typeof H.getInbox>> {
  return rpc<R<typeof H.getInbox>>('inbox', 'getInbox', workspaceId, opts)
}
export async function assignInboxItem(workspaceId: string, id: string, userId: string | null) {
  return guard(() => rpc<R<typeof H.assignInboxItem>>('inbox', 'assignInboxItem', workspaceId, id, userId))
}
export async function setInboxStatus(workspaceId: string, id: string, status: 'open' | 'progress' | 'done') {
  return guard(() => rpc<R<typeof H.setInboxStatus>>('inbox', 'setInboxStatus', workspaceId, id, status))
}
export async function replyInboxItem(workspaceId: string, id: string, text: string) {
  return guard(() => rpc<R<typeof H.replyInboxItem>>('inbox', 'replyInboxItem', workspaceId, id, text))
}
export async function hideInboxItem(workspaceId: string, id: string, hidden: boolean) {
  return guard(() => rpc<R<typeof H.hideInboxItem>>('inbox', 'hideInboxItem', workspaceId, id, hidden))
}

export async function getDmInbox(workspaceId: string, refresh?: boolean): Promise<R<typeof H.getDmInbox>> {
  return rpc<R<typeof H.getDmInbox>>('inbox', 'getDmInbox', workspaceId, refresh)
}
export async function sendDmReply(workspaceId: string, platform: string, conversationId: string, recipientId: string | null, text: string) {
  return guard(() => rpc<R<typeof H.sendDmReply>>('inbox', 'sendDmReply', workspaceId, platform, conversationId, recipientId, text))
}

export async function likeInboxItem(workspaceId: string, id: string, on: boolean) {
  return guard(() => rpc<R<typeof H.likeInboxItem>>('inbox', 'likeInboxItem', workspaceId, id, on))
}
export async function pinInboxItem(workspaceId: string, id: string, on: boolean) {
  return guard(() => rpc<R<typeof H.pinInboxItem>>('inbox', 'pinInboxItem', workspaceId, id, on))
}
export async function deleteInboxItem(workspaceId: string, id: string) {
  return guard(() => rpc<R<typeof H.deleteInboxItem>>('inbox', 'deleteInboxItem', workspaceId, id))
}

type Btn = { title: string; url: string }
export async function getAutomation(workspaceId: string) {
  return rpc<R<typeof H.getAutomation>>('inbox', 'getAutomation', workspaceId)
}
export async function createAutoRule(workspaceId: string, input: { message: string; triggers: string[]; keywords: string[]; buttons: Btn[]; cooldownHours?: number }) {
  return rpc<R<typeof H.createAutoRule>>('inbox', 'createAutoRule', workspaceId, input)
}
export async function setAutoRule(workspaceId: string, ruleId: string, action: 'pause' | 'resume' | 'delete') {
  return rpc<R<typeof H.setAutoRule>>('inbox', 'setAutoRule', workspaceId, ruleId, action)
}
export async function startAutoMonitor(workspaceId: string, input: { platform: string; postUrl: string; message: string; keywords: string[]; buttons: Btn[] }) {
  return rpc<R<typeof H.startAutoMonitor>>('inbox', 'startAutoMonitor', workspaceId, input)
}
export async function setAutoMonitor(workspaceId: string, id: string, action: 'pause' | 'resume' | 'stop' | 'delete') {
  return rpc<R<typeof H.setAutoMonitor>>('inbox', 'setAutoMonitor', workspaceId, id, action)
}

export async function markInboxRead(workspaceId: string, ids: string[] | 'all') {
  return rpc<R<typeof H.markInboxRead>>('inbox', 'markInboxRead', workspaceId, ids)
}
export async function privateReplyInboxItem(workspaceId: string, id: string, text: string) {
  return guard(() => rpc<R<typeof H.privateReplyInboxItem>>('inbox', 'privateReplyInboxItem', workspaceId, id, text))
}
