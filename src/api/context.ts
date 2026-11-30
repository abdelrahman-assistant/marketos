import type { FastifyRequest } from 'fastify'
import { validateSession } from './auth-core'
import { validateMcpToken } from './handlers/mcp'
import type { Lang } from '@/lib/i18n/dictionary'

export interface ApiCtx {
  user: { id: string; email: string | null; displayName: string | null; isAdmin: boolean; metadata: unknown }
  lang: Lang
}

const SESSION_COOKIE = process.env.SESSION_COOKIE_NAME || 'session_token'

/**
 * Authenticate an API request. The Next.js frontend forwards the user's
 * session cookie as `x-session-token` (server-to-server only); the API
 * validates it against the sessions table (single source of truth).
 */
export async function getCtx(req: FastifyRequest): Promise<ApiCtx | null> {
  const token =
    (req.headers['x-session-token'] as string | undefined) ||
    extractCookie(req.headers.cookie, SESSION_COOKIE)
  if (!token) return null
  // MCP / personal access tokens are validated against their own table; they
  // are bound to one user exactly like a session.
  if (token.startsWith('mos_')) {
    const hit = await validateMcpToken(token)
    if (!hit) return null
    return { user: hit.user as ApiCtx['user'], lang: 'ar' as Lang }
  }
  const user = await validateSession(token)
  if (!user) return null
  const lang: Lang = req.headers['x-user-lang'] === 'en' ? 'en' : 'ar'
  return { user: user as ApiCtx['user'], lang }
}

function extractCookie(header: string | undefined, name: string): string | null {
  if (!header) return null
  for (const part of header.split(';')) {
    const [k, ...v] = part.trim().split('=')
    if (k === name) return decodeURIComponent(v.join('='))
  }
  return null
}
