'use server'

import { rpc } from '@/lib/api-client'
import type * as H from '@/api/handlers/slots'
export type { PublishSlot } from '@/api/handlers/slots'
type R<F> = F extends (...a: never[]) => Promise<infer T> ? T : never

export async function getPublishSlots(workspaceId: string): Promise<R<typeof H.getPublishSlots>> {
  return rpc<R<typeof H.getPublishSlots>>('slots', 'getPublishSlots', workspaceId)
}
export async function setPublishSlots(workspaceId: string, slots: H.PublishSlot[]) {
  return rpc<R<typeof H.setPublishSlots>>('slots', 'setPublishSlots', workspaceId, slots)
}
export async function getBestTimes(workspaceId: string, timezone: string) {
  return rpc<R<typeof H.getBestTimes>>('slots', 'getBestTimes', workspaceId, timezone)
}
