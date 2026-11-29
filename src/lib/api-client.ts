import { cookies } from 'next/headers'

const API_URL = process.env.API_INTERNAL_URL || 'http://localhost:4000'
const SESSION_COOKIE = process.env.SESSION_COOKIE_NAME || 'session_token'
const LANG_COOKIE = 'marketos-lang'

/**
 * Server-side RPC bridge to the MarketOS API (Fastify). Forwards the user's
 * session token + language so the API can authenticate and localize.
 * Throws Error with the API's message on failure (matches the throw-based
 * contract of the original server actions).
 */
export async function rpc<T = unknown>(module: string, fn: string, ...args: unknown[]): Promise<T> {
  const store = await cookies()
  const token = store.get(SESSION_COOKIE)?.value
  const lang = store.get(LANG_COOKIE)?.value === 'en' ? 'en' : 'ar'

  const res = await fetch(`${API_URL}/rpc/${module}/${fn}`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-session-token': token ?? '',
      'x-user-lang': lang,
    },
    body: JSON.stringify(args),
    cache: 'no-store',
  })

  const data = (await res.json().catch(() => ({}))) as { result?: T; error?: string }
  if (!res.ok) throw new Error(data.error || `API error ${res.status}`)
  return data.result as T
}

/** RPC without session cookies (safe inside unstable_cache / static rendering). */
export async function rpcPublic<T = unknown>(module: string, fn: string, ...args: unknown[]): Promise<T> {
  const res = await fetch(`${API_URL}/rpc/${module}/${fn}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(args),
    cache: 'no-store',
  })
  const data = (await res.json().catch(() => ({}))) as { result?: T; error?: string }
  if (!res.ok) throw new Error(data.error || `API error ${res.status}`)
  return data.result as T
}
