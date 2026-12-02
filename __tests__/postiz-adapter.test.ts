import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import fs from 'fs/promises'
import os from 'os'
import path from 'path'

const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'postiz-test-'))
process.env.UPLOAD_DIR = tmp
await fs.writeFile(path.join(tmp, 'photo.webp'), Buffer.from([0x52, 0x49, 0x46, 0x46, 1, 2, 3, 4]))

const { postizPublisher, postizBaseUrl } = await import('@/lib/publishing/postiz')

type Call = { url: string; method: string; headers: Record<string, string>; body: unknown }
let calls: Call[] = []

function stubFetch(handler: (call: Call) => { status?: number; json?: unknown }) {
  vi.stubGlobal('fetch', async (url: string, init: RequestInit = {}) => {
    const call: Call = {
      url: String(url),
      method: String(init.method || 'GET'),
      headers: (init.headers ?? {}) as Record<string, string>,
      body: init.body,
    }
    calls.push(call)
    const out = handler(call)
    return new Response(JSON.stringify(out.json ?? {}), { status: out.status ?? 200, headers: { 'content-type': 'application/json' } })
  })
}

const cfg = { apiUrl: 'https://api.postiz.com', apiKey: 'pos_test', integrationId: 'int_1' }

beforeEach(() => {
  calls = []
})
afterEach(() => {
  vi.unstubAllGlobals()
})

describe('postizBaseUrl', () => {
  it('accepts the cloud host and a self-hosted base path', () => {
    expect(postizBaseUrl({ apiUrl: 'https://api.postiz.com' })).toBe('https://api.postiz.com/public/v1')
    expect(postizBaseUrl({ apiUrl: 'https://postiz.example.com/api/' })).toBe('https://postiz.example.com/api/public/v1')
  })

  it.each([
    'http://api.postiz.com',
    'https://localhost',
    'https://127.0.0.1',
    'https://10.1.2.3',
    'https://192.168.1.10',
    'https://172.20.0.5',
    'https://169.254.169.254',
    'https://postiz.local',
    'https://redis.internal',
    'not a url',
    '',
  ])('rejects %s', (apiUrl) => {
    expect(() => postizBaseUrl({ apiUrl })).toThrow()
  })
})

describe('postiz publish', () => {
  it('uploads local media, then schedules the post with the media ids', async () => {
    stubFetch((call) => {
      if (call.url.endsWith('/integrations')) return { json: [{ id: 'int_1', identifier: 'bluesky', name: 'My Bluesky' }] }
      if (call.url.endsWith('/upload')) return { json: { id: 'media_9', path: 'https://uploads.postiz.com/photo.webp' } }
      if (call.url.endsWith('/posts')) return { json: { id: 'post_77' } }
      return { status: 404 }
    })

    const when = new Date('2026-12-01T10:12:00.000Z')
    const result = await postizPublisher.publish(cfg, {
      text: 'Mad Max is my favorite game',
      mediaUrls: ['/uploads/photo.webp'],
      scheduledFor: when,
    })

    expect(result).toEqual({ externalId: 'post_77' })
    expect(calls.map((c) => c.url.replace('https://api.postiz.com/public/v1', ''))).toEqual(['/integrations', '/upload', '/posts'])
    expect(calls[1].method).toBe('POST')
    expect(calls[1].body).toBeInstanceOf(FormData)
    expect(calls[1].headers.authorization).toBe('pos_test')

    const sent = JSON.parse(String(calls[2].body))
    expect(sent).toMatchObject({
      type: 'schedule',
      date: when.toISOString(),
      shortLink: false,
      tags: [],
      posts: [
        {
          integration: { id: 'int_1' },
          value: [{ content: 'Mad Max is my favorite game', image: [{ id: 'media_9', path: 'https://uploads.postiz.com/photo.webp' }] }],
          settings: { __type: 'bluesky' },
        },
      ],
    })
  })

  it('posts now without media and honours an explicit channel type', async () => {
    stubFetch((call) => (call.url.endsWith('/posts') ? { json: { id: 'post_1' } } : { status: 404 }))
    await postizPublisher.publish({ ...cfg, channelType: 'instagram' }, { text: 'hello', mediaUrls: [] })
    expect(calls).toHaveLength(1)
    const sent = JSON.parse(String(calls[0].body))
    expect(sent.type).toBe('now')
    expect(sent.date).toBeUndefined()
    expect(sent.posts[0].value[0].image).toEqual([])
    expect(sent.posts[0].settings.__type).toBe('instagram')
  })

  it('fails clearly when the media file is missing', async () => {
    stubFetch((call) => (call.url.endsWith('/integrations') ? { json: [{ id: 'int_1', identifier: 'bluesky' }] } : { status: 404 }))
    await expect(
      postizPublisher.publish(cfg, { text: 'x', mediaUrls: ['/uploads/nope.png'] }),
    ).rejects.toThrow(/media file was not found/i)
  })

  it('treats a rejected key as permanent and a 500 as retryable', async () => {
    stubFetch(() => ({ status: 401 }))
    await expect(postizPublisher.publish({ ...cfg, channelType: 'bluesky' }, { text: 'x', mediaUrls: [] })).rejects.toMatchObject({ retryable: false })
    stubFetch(() => ({ status: 500 }))
    await expect(postizPublisher.publish({ ...cfg, channelType: 'bluesky' }, { text: 'x', mediaUrls: [] })).rejects.toMatchObject({ retryable: true })
  })

  it('requires an api key and a channel id', async () => {
    await expect(postizPublisher.publish({ apiUrl: cfg.apiUrl, apiKey: '', integrationId: 'int_1' }, { text: 'x', mediaUrls: [] })).rejects.toThrow(/API key/)
    await expect(postizPublisher.publish({ apiUrl: cfg.apiUrl, apiKey: 'k', integrationId: '' }, { text: 'x', mediaUrls: [] })).rejects.toThrow(/channel/i)
  })
})

describe('postiz check', () => {
  it('reports the channel name when the channel is connected', async () => {
    stubFetch(() => ({ json: [{ id: 'int_1', identifier: 'bluesky', name: 'My Bluesky' }] }))
    await expect(postizPublisher.check(cfg)).resolves.toEqual({ ok: true, account: 'My Bluesky' })
  })

  it('reports a clear error when the channel is not in Postiz', async () => {
    stubFetch(() => ({ json: [{ id: 'other', identifier: 'bluesky' }] }))
    await expect(postizPublisher.check(cfg)).resolves.toMatchObject({ ok: false })
  })
})

describe('postiz connect link and channel removal', () => {
  it('requests a linkedin-page connect link with the callback url', async () => {
    const { postizConnectLink } = await import('@/lib/publishing/postiz')
    stubFetch(() => ({ json: { url: 'https://platform.postiz.com/integrations/connect/abc' } }))
    const url = await postizConnectLink(cfg, 'linkedin-page', 'https://marktos.online/api/social/linkedin_page/callback?state=s')
    expect(url).toBe('https://platform.postiz.com/integrations/connect/abc')
    expect(calls[0].url).toBe('https://api.postiz.com/public/v1/integrations/connect')
    expect(calls[0].method).toBe('POST')
    expect(JSON.parse(String(calls[0].body))).toEqual({ integration: 'linkedin-page', redirectUrl: 'https://marktos.online/api/social/linkedin_page/callback?state=s' })
  })
  it('maps plan-full, bad key and bad responses to clear errors', async () => {
    const { postizConnectLink } = await import('@/lib/publishing/postiz')
    stubFetch(() => ({ status: 402 }))
    await expect(postizConnectLink(cfg, 'linkedin-page', 'https://x.y/z')).rejects.toThrow(/no channel slots/)
    stubFetch(() => ({ status: 401 }))
    await expect(postizConnectLink(cfg, 'linkedin-page', 'https://x.y/z')).rejects.toThrow(/rejected the API key/)
    stubFetch(() => ({ json: { url: 'http://insecure.example/x' } }))
    await expect(postizConnectLink(cfg, 'linkedin-page', 'https://x.y/z')).rejects.toThrow(/refused/)
  })
  it('deletes a channel, treats 404 as already gone', async () => {
    const { postizDeleteChannel } = await import('@/lib/publishing/postiz')
    stubFetch(() => ({ status: 200 }))
    await postizDeleteChannel(cfg, 'int/1')
    expect(calls[0].url).toBe('https://api.postiz.com/public/v1/integrations/int%2F1')
    expect(calls[0].method).toBe('DELETE')
    stubFetch(() => ({ status: 404 }))
    await expect(postizDeleteChannel(cfg, 'gone')).resolves.toBeUndefined()
    stubFetch(() => ({ status: 500 }))
    await expect(postizDeleteChannel(cfg, 'x')).rejects.toThrow()
  })
  it('publishes a page post without listing channels (30 req/h limit)', async () => {
    stubFetch((c) => (c.url.endsWith('/posts') ? { json: { id: 'p1' } } : { json: {} }))
    const r = await postizPublisher.publish({ ...cfg, channelType: 'linkedin-page' }, { text: 'hello', mediaUrls: [] })
    expect(r.externalId).toBe('p1')
    expect(calls.filter((c) => c.url.endsWith('/integrations')).length).toBe(0)
    expect(calls.length).toBe(1)
  })
})
