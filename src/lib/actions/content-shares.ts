'use server'

import { revalidatePath } from 'next/cache'
import { rpc } from '@/lib/api-client'
import type * as H from '@/api/handlers/content-shares'
import type { ContentShare } from '@/types'
import type { PublicContentShareData } from '@/api/handlers/content-shares'
export type { PublicContentShareData } from '@/api/handlers/content-shares'
type R<F> = F extends (...a: never[]) => Promise<infer T> ? T : never

export async function createContentShare(contentId: string): Promise<ContentShare> {
  const result = await rpc<R<typeof H.createContentShare>>('content-shares', 'createContentShare', contentId)
  revalidatePath('/content')
  return result
}

export async function revokeContentShare(shareId: string) {
  const result = await rpc<R<typeof H.revokeContentShare>>('content-shares', 'revokeContentShare', shareId)
  revalidatePath('/content')
  return result
}

export async function getContentShare(contentId: string): Promise<ContentShare | null> {
  const result = await rpc<R<typeof H.getContentShare>>('content-shares', 'getContentShare', contentId)
  return result
}

export async function getPublicContentShare(publicId: string): Promise<PublicContentShareData | null> {
  const result = await rpc<R<typeof H.getPublicContentShare>>('content-shares', 'getPublicContentShare', publicId)
  return result
}

