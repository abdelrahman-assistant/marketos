'use server'

import { rpc } from '@/lib/api-client'
import { safe, type ActionResult } from '@/lib/action-result'
import type * as H from '@/api/handlers/ideas'

import type { IdeaRow, IdeaInput } from '@/api/handlers/ideas'
export type { IdeaStatus, IdeaRow, IdeaInput } from '@/api/handlers/ideas'
type R<F> = F extends (...a: never[]) => Promise<infer T> ? T : never

export async function listIdeas(workspaceId: string): Promise<ActionResult<IdeaRow[]>> {
  return safe(() => rpc<R<typeof H.listIdeas>>('ideas', 'listIdeas', workspaceId))
}
export async function createIdea(workspaceId: string, input: IdeaInput): Promise<ActionResult<IdeaRow>> {
  return safe(() => rpc<R<typeof H.createIdea>>('ideas', 'createIdea', workspaceId, input))
}
export async function updateIdea(id: string, input: Partial<IdeaInput>): Promise<ActionResult<IdeaRow>> {
  return safe(() => rpc<R<typeof H.updateIdea>>('ideas', 'updateIdea', id, input))
}
export async function deleteIdea(id: string): Promise<ActionResult<null>> {
  return safe(() => rpc<R<typeof H.deleteIdea>>('ideas', 'deleteIdea', id))
}
export async function ideaToPost(id: string): Promise<ActionResult<{ content_id: string }>> {
  return safe(() => rpc<R<typeof H.ideaToPost>>('ideas', 'ideaToPost', id))
}
