import { describe, it, expect, vi, afterEach } from 'vitest'
import { blueskyPublisher, linkFacets } from '@/lib/publishing/bluesky'
import { PublishError } from '@/lib/publishing'

afterEach(() => vi.restoreAllMocks())
const cfg = { handle: '@me.bsky.social', appPassword: 'abcd-efgh' }
const ok = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status })

describe('bluesky adapter', () => {
  it('creates a session then a post, returns url', async () => {
    const f = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(ok({ did: 'did:plc:1', handle: 'me.bsky.social', accessJwt: 'jwt' }))
      .mockResolvedValueOnce(ok({ uri: 'at://did:plc:1/app.bsky.feed.post/3k' }))
    const r = await blueskyPublisher.publish(cfg, { text: 'hi https://x.com/a.', mediaUrls: [] })
    expect(r.externalUrl).toBe('https://bsky.app/profile/me.bsky.social/post/3k')
    const body = JSON.parse(String(f.mock.calls[1][1]?.body))
    expect(body.record.facets[0].features[0].uri).toBe('https://x.com/a')
    expect(f.mock.calls[0][1]?.body).toContain('me.bsky.social')
  })
  it('rejects bad credentials without retry', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(ok({}, 401))
    await expect(blueskyPublisher.publish(cfg, { text: 'x', mediaUrls: [] })).rejects.toMatchObject({ retryable: false })
  })
  it('marks 5xx retryable', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(ok({}, 503))
    const e = await blueskyPublisher.publish(cfg, { text: 'x', mediaUrls: [] }).catch((x) => x)
    expect(e).toBeInstanceOf(PublishError)
    expect(e.retryable).toBe(true)
  })
  it('rejects over-length text before any network call', async () => {
    const f = vi.spyOn(globalThis, 'fetch')
    await expect(blueskyPublisher.publish(cfg, { text: 'a'.repeat(301), mediaUrls: [] })).rejects.toThrow('300')
    expect(f).not.toHaveBeenCalled()
  })
  it('facet byte offsets are utf8', () => {
    expect(linkFacets('مرحبا https://a.co')[0]).toMatchObject({ index: { byteStart: 11 } })
  })
  it('stubs never call the network', async () => {
    const f = vi.spyOn(globalThis, 'fetch')
    const { PUBLISHERS } = await import('@/lib/publishing')
    expect((await PUBLISHERS.meta.check({})).ok).toBe(false)
    await expect(PUBLISHERS.postiz.publish({}, { text: 'x', mediaUrls: [] })).rejects.toThrow()
    expect(f).not.toHaveBeenCalled()
  })
})

describe('crypto key formats', () => {
  it('round-trips with a hex key and a base64 key', async () => {
    const { encryptToken, decryptToken } = await import('@/lib/crypto')
    process.env.ENCRYPTION_KEY = 'ab'.repeat(32)
    expect(decryptToken(encryptToken('s3cret'))).toBe('s3cret')
    process.env.ENCRYPTION_KEY = Buffer.alloc(32, 7).toString('base64')
    expect(decryptToken(encryptToken('x'))).toBe('x')
  })
})
