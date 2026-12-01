import { describe, it, expect, vi } from 'vitest'
vi.mock('@/lib/prisma', () => ({ prisma: {} }))
import { cleanInstance } from '@/lib/publishing/mastodon'

describe('cleanInstance', () => {
  it('normalizes typed servers', () => {
    expect(cleanInstance('https://Mastodon.Social/')).toBe('mastodon.social')
    expect(cleanInstance('@user@fosstodon.org')).toBe('fosstodon.org')
  })
  it('rejects private and malformed hosts', () => {
    for (const bad of ['localhost', '127.0.0.1', '10.0.0.5', 'foo', 'a.local', 'x.internal', '', 'a b.com']) expect(() => cleanInstance(bad)).toThrow()
  })
})
