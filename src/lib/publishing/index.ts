import { blueskyPublisher } from './bluesky'
import { metaPublisher } from './meta'
import { uploadPostPublisher } from './uploadpost'
import type { ProviderId, Publisher } from './types'

export const PUBLISHERS: Record<ProviderId, Publisher> = {
  bluesky: blueskyPublisher,
  meta: metaPublisher,
  uploadpost: uploadPostPublisher,
}

export function getPublisher(id: string): Publisher | null {
  return (PUBLISHERS as Record<string, Publisher | undefined>)[id] ?? null
}
export * from './types'
