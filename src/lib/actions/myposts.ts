'use server'

import { rpc } from '@/lib/api-client'
import type * as H from '@/api/handlers/myposts'
export type { MyPost, MyPosts } from '@/api/handlers/myposts'
type R<F> = F extends (...a: never[]) => Promise<infer T> ? T : never

export async function getMyPosts(workspaceId: string, refresh?: boolean): Promise<R<typeof H.getMyPosts>> {
  return rpc<R<typeof H.getMyPosts>>('myposts', 'getMyPosts', workspaceId, refresh)
}
export async function getMyPostMetrics(workspaceId: string, platform: string, postId: string): Promise<R<typeof H.getMyPostMetrics>> {
  return rpc<R<typeof H.getMyPostMetrics>>('myposts', 'getMyPostMetrics', workspaceId, platform, postId)
}
