import dns from 'dns/promises'
import net from 'net'
import { decryptToken } from '@/lib/crypto'

const MAX_TOKENS = 600
const TIMEOUT_MS = 60_000

function isPrivateIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split('.').map(Number)
    return (
      a === 10 || a === 127 || a === 0 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 100 && b >= 64 && b <= 127) ||
      a >= 224
    )
  }
  const v = ip.toLowerCase()
  if (v.startsWith('::ffff:')) return isPrivateIp(v.slice(7))
  return v === '::1' || v === '::' || v.startsWith('fc') || v.startsWith('fd') || v.startsWith('fe80')
}

/** Validate a provider base URL: https only, public host (blocks SSRF to the server's own network). */
export async function assertSafeBaseUrl(raw: string): Promise<string> {
  let u: URL
  try {
    u = new URL(raw.trim())
  } catch {
    throw new Error('Base URL is not a valid URL')
  }
  if (u.protocol !== 'https:') throw new Error('Base URL must start with https://')
  if (u.username || u.password) throw new Error('Base URL must not contain credentials')
  const host = u.hostname.replace(/^\[|\]$/g, '')
  const ips = net.isIP(host) ? [host] : (await dns.lookup(host, { all: true })).map((r) => r.address)
  if (!ips.length || ips.some(isPrivateIp)) throw new Error('Base URL must point to a public host')
  return u.toString().replace(/\/+$/, '')
}

export interface ChatMsg { role: 'system' | 'user' | 'assistant'; content: string }

export interface ProviderCfg { baseUrl: string; secretEnc: string }

/** One OpenAI-compatible chat completion. The key is decrypted here and never leaves this function. */
export interface ChatResult { text: string; usage: { input: number; output: number } }

/** One OpenAI-compatible chat completion. The key is decrypted here and never leaves this function. */
export async function chatComplete(p: ProviderCfg, model: string, messages: ChatMsg[], maxTokens = MAX_TOKENS): Promise<ChatResult> {
  const baseUrl = await assertSafeBaseUrl(p.baseUrl)
  const key = decryptToken(p.secretEnc)
  if (!key) throw new Error('Provider key is missing')
  const ctl = new AbortController()
  const timer = setTimeout(() => ctl.abort(), TIMEOUT_MS)
  try {
    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
      body: JSON.stringify({ model, messages, max_tokens: Math.max(maxTokens, 3000), temperature: 0.5, stream: false }),
      signal: ctl.signal,
      redirect: 'error',
    })
    const raw = await res.text()
    if (!res.ok) {
      // surface the provider's reason without echoing anything key-like
      let msg = `Provider returned ${res.status}`
      try {
        const j = JSON.parse(raw) as { error?: { message?: string } | string; detail?: string; message?: string; title?: string }
        const m = (typeof j.error === 'string' ? j.error : j.error?.message) || j.detail || j.message || j.title
        if (typeof m === 'string' && m) msg += `: ${m.slice(0, 200)}`
      } catch { /* non-JSON body */ }
      throw new Error(msg.split(key).join('***'))
    }
    const j = JSON.parse(raw) as { choices?: { message?: { content?: unknown }; finish_reason?: string }[]; usage?: { prompt_tokens?: number; completion_tokens?: number } }
    const c = j.choices?.[0]?.message?.content
    let text = typeof c === 'string' ? c : Array.isArray(c) ? c.map((x) => (typeof x === 'string' ? x : (x as { text?: string })?.text ?? '')).join('') : ''
    text = text.replace(/<think>[\s\S]*?<\/think>/gi, '')
    if (!text.trim()) throw new Error(`Provider returned an empty answer${j.choices?.[0]?.finish_reason ? ` (${j.choices[0].finish_reason}); try a non-reasoning model` : ''}`)
    return {
      text: text.trim(),
      usage: { input: j.usage?.prompt_tokens ?? 0, output: j.usage?.completion_tokens ?? 0 },
    }
  } catch (e) {
    if (e instanceof Error && e.name === 'AbortError') throw new Error('Provider timed out')
    if (e instanceof TypeError) throw new Error('Could not reach the provider. Check the base URL.')
    throw e
  } finally {
    clearTimeout(timer)
  }
}
