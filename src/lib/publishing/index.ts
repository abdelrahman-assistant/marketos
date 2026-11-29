import { blueskyPublisher } from './bluesky'
import { postizPublisher } from './postiz'
import { metaPublisher } from './meta'
import type { ProviderId, Publisher } from './types'

export const PUBLISHERS: Record<ProviderId, Publisher> = {
  bluesky: blueskyPublisher,
  postiz: postizPublisher,
  meta: metaPublisher,
}

export function getPublisher(id: string): Publisher | null {
  return (PUBLISHERS as Record<string, Publisher | undefined>)[id] ?? null
}
export * from './types'
