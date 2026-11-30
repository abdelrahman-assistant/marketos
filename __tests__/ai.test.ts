import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

process.env.ENCRYPTION_KEY = 'a'.repeat(64)

describe('ai provider safety', () => {
  beforeEach(() => vi.resetModules())
  afterEach(() => vi.unstubAllGlobals())

  it('rejects http, credentials and private hosts', async () => {
    const { assertSafeBaseUrl } = await import('@/lib/ai')
    await expect(assertSafeBaseUrl('http://8.8.8.8/v1')).rejects.toThrow(/https/)
    await expect(assertSafeBaseUrl('https://127.0.0.1/v1')).rejects.toThrow(/public/)
    await expect(assertSafeBaseUrl('https://10.0.0.5/v1')).rejects.toThrow(/public/)
    await expect(assertSafeBaseUrl('https://169.254.169.254/latest')).rejects.toThrow(/public/)
    await expect(assertSafeBaseUrl('https://[::1]/v1')).rejects.toThrow(/public/)
    await expect(assertSafeBaseUrl('https://u:p@8.8.8.8/v1')).rejects.toThrow(/credentials/)
    await expect(assertSafeBaseUrl('https://8.8.8.8/v1/')).resolves.toBe('https://8.8.8.8/v1')
  })

  it('calls chat/completions with the decrypted key and never leaks it in errors', async () => {
    const { encryptToken } = await import('@/lib/crypto')
    const { chatComplete } = await import('@/lib/ai')
    const secretEnc = encryptToken('sk-test-SECRET1234')
    const fetchMock = vi.fn(async (_url: string, init: RequestInit) => {
      expect((init.headers as Record<string, string>).authorization).toBe('Bearer sk-test-SECRET1234')
      return new Response(JSON.stringify({ choices: [{ message: { content: ' hello ' } }] }), { status: 200 })
    })
    vi.stubGlobal('fetch', fetchMock)
    const out = await chatComplete({ baseUrl: 'https://8.8.8.8/v1', secretEnc }, 'm', [{ role: 'user', content: 'hi' }])
    expect(out).toBe('hello')
    expect(fetchMock.mock.calls[0][0]).toBe('https://8.8.8.8/v1/chat/completions')

    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ error: { message: 'bad key sk-test-SECRET1234' } }), { status: 401 })))
    await expect(chatComplete({ baseUrl: 'https://8.8.8.8/v1', secretEnc }, 'm', [{ role: 'user', content: 'hi' }])).rejects.toThrow(/401/)
    await chatComplete({ baseUrl: 'https://8.8.8.8/v1', secretEnc }, 'm', []).catch((e: Error) => expect(e.message).not.toContain('SECRET1234'))
  })
})
