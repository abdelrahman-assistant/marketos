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

/**
 * RPC as an explicit bearer token (MCP / personal access tokens). Used by the
 * MCP endpoint, which has no cookie session.
 */
export async function rpcAs<T = unknown>(
  token: string,
  module: string,
  fn: string,
  ...args: unknown[]
): Promise<T> {
  const res = await fetch(`${API_URL}/rpc/${module}/${fn}`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-session-token': token,
      'x-user-lang': 'en',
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

export interface RouteResult {
  status: number
  json?: unknown
  redirect?: string
  cookies?: { name: string; value: string; maxAge: number; httpOnly?: boolean }[]
}

/**
 * Forward a Next route handler's request to the API's route handler of the
 * same name. The API owns the logic; this returns the equivalent response.
 */
export async function proxyRoute(name: string, request: Request): Promise<Response> {
  let body: unknown = null
  let rawBody = ''
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    rawBody = await request.text()
    try { body = JSON.parse(rawBody) } catch { body = null }
  }
  const query = Object.fromEntries(new URL(request.url).searchParams.entries())
  const result = await rpc<RouteResult>('routes', name, { method: request.method, query, body, rawBody, cookies: Object.fromEntries((request.headers.get('cookie') || '').split(/;\s*/).map((c) => c.split('=')).filter((kv) => (kv[0] === 'g_state' || kv[0] === 'mos_age13' || kv[0] === 'mos_cl') && kv[1])), headers: { authorization: request.headers.get('authorization') || '', hmac: request.headers.get('hmac') || request.headers.get('x-hmac') || '', 'stripe-signature': request.headers.get('stripe-signature') || '', 'xpay-signature': request.headers.get('xpay-signature') || '', 'webhook-id': request.headers.get('webhook-id') || '', 'webhook-timestamp': request.headers.get('webhook-timestamp') || '', 'webhook-signature': request.headers.get('webhook-signature') || '' } })
  if (result.redirect) {
    const h = new Headers({ location: result.redirect })
    for (const c of result.cookies ?? []) {
      h.append('set-cookie', `${c.name}=${encodeURIComponent(c.value)}; Path=/; Max-Age=${c.maxAge}; SameSite=Lax${c.httpOnly === false ? '' : '; HttpOnly'}${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`)
    }
    return new Response(null, { status: 307, headers: h })
  }
  return Response.json(result.json ?? null, { status: result.status })
}
