import crypto from 'crypto'
import { prisma } from '@/lib/prisma'
import { hashToken } from '../auth-core'
import { requireUserCtx } from '../guards'
import type { ApiCtx } from '../context'
import type { Handler } from '../rpc'

/**
 * MCP (Model Context Protocol) support: a small OAuth 2.1 authorization
 * server so AI clients (Claude, ChatGPT, Cursor, Claude Code) can connect to
 * MarketOS and act as one user. Every token belongs to exactly one user and
 * every tool call runs through the same handlers (and the same role checks)
 * as the web app, so a token can never reach another account's workspaces.
 */

const ACCESS_TTL_MS = 60 * 60 * 1000 // 1 hour
const REFRESH_TTL_MS = 30 * 24 * 60 * 60 * 1000 // 30 days
const CODE_TTL_MS = 5 * 60 * 1000 // 5 minutes
const SCOPE = 'marketos'

function rand(bytes = 32) {
  return crypto.randomBytes(bytes).toString('base64url')
}

function sha256b64url(value: string) {
  return crypto.createHash('sha256').update(value).digest('base64url')
}

function isHttpUrl(value: string) {
  try {
    const u = new URL(value)
    return u.protocol === 'https:' || u.protocol === 'http:'
  } catch {
    return false
  }
}

async function issueTokens(input: {
  userId: string
  clientId: string | null
  clientName: string | null
  kind?: 'access' | 'pat'
  label?: string | null
}) {
  const access = `mos_${rand()}`
  const refresh = input.kind === 'pat' ? null : `mosr_${rand()}`
  const now = Date.now()
  await prisma.mcpToken.create({
    data: {
      tokenHash: hashToken(access),
      kind: input.kind ?? 'access',
      userId: input.userId,
      clientId: input.clientId,
      clientName: input.clientName,
      scope: SCOPE,
      label: input.label ?? null,
      expiresAt: input.kind === 'pat' ? null : new Date(now + ACCESS_TTL_MS),
    },
  })
  if (refresh) {
    await prisma.mcpToken.create({
      data: {
        tokenHash: hashToken(refresh),
        kind: 'refresh',
        userId: input.userId,
        clientId: input.clientId,
        clientName: input.clientName,
        scope: SCOPE,
        expiresAt: new Date(now + REFRESH_TTL_MS),
      },
    })
  }
  return {
    access_token: access,
    token_type: 'Bearer',
    expires_in: Math.floor(ACCESS_TTL_MS / 1000),
    refresh_token: refresh ?? undefined,
    scope: SCOPE,
  }
}

/** Validate a bearer token (access or personal access token) and return its user. */
export async function validateMcpToken(token: string) {
  if (!token.startsWith('mos_')) return null
  const row = await prisma.mcpToken.findUnique({ where: { tokenHash: hashToken(token) } })
  if (!row) return null
  if (row.kind === 'refresh') return null
  if (row.revokedAt) return null
  if (row.expiresAt && row.expiresAt < new Date()) return null
  // Touch last-used at most once a minute to keep writes cheap.
  if (!row.lastUsedAt || Date.now() - row.lastUsedAt.getTime() > 60_000) {
    await prisma.mcpToken.update({ where: { id: row.id }, data: { lastUsedAt: new Date() } }).catch(() => {})
  }
  const user = await prisma.user.findUnique({
    where: { id: row.userId },
    select: { id: true, email: true, displayName: true, isAdmin: true, metadata: true },
  })
  if (!user) return null
  return { user, clientId: row.clientId, clientName: row.clientName }
}

// ---------------------------------------------------------------------------
// OAuth 2.1 (public clients + PKCE, dynamic client registration)
// ---------------------------------------------------------------------------

export async function oauthRegister(
  _ctx: ApiCtx | null,
  input: { client_name?: string; redirect_uris?: string[]; client_name_hint?: string },
) {
  const uris = Array.isArray(input?.redirect_uris) ? input.redirect_uris.filter((u) => typeof u === 'string') : []
  if (!uris.length) throw new Error('redirect_uris is required')
  if (uris.length > 10) throw new Error('Too many redirect URIs')
  for (const uri of uris) {
    if (!isHttpUrl(uri)) throw new Error('Invalid redirect URI')
  }
  const name = String(input?.client_name || input?.client_name_hint || 'AI assistant').slice(0, 120)
  const client = await prisma.mcpClient.create({
    data: { clientId: `mcpc_${rand(16)}`, clientName: name, redirectUris: uris },
  })
  return {
    client_id: client.clientId,
    client_name: client.clientName,
    redirect_uris: client.redirectUris,
    token_endpoint_auth_method: 'none',
    grant_types: ['authorization_code', 'refresh_token'],
    response_types: ['code'],
  }
}

/** Called by the consent page (authenticated): mint a one-time code and return the client redirect URL. */
export async function oauthAuthorize(
  ctx: ApiCtx | null,
  input: {
    client_id?: string
    redirect_uri?: string
    code_challenge?: string
    code_challenge_method?: string
    state?: string
    scope?: string
  },
) {
  const { user } = requireUserCtx(ctx)
  const clientId = String(input?.client_id || '')
  const redirectUri = String(input?.redirect_uri || '')
  const challenge = String(input?.code_challenge || '')
  const method = String(input?.code_challenge_method || 'S256')
  if (!clientId || !redirectUri) throw new Error('Missing client')
  if (method !== 'S256') throw new Error('Only S256 PKCE is supported')
  if (!challenge || challenge.length < 32) throw new Error('Missing PKCE challenge')

  const client = await prisma.mcpClient.findUnique({ where: { clientId } })
  if (!client) throw new Error('Unknown client')
  if (!client.redirectUris.includes(redirectUri)) throw new Error('Redirect URI not registered')

  const code = rand(32)
  await prisma.mcpAuthCode.create({
    data: {
      codeHash: hashToken(code),
      clientId: client.clientId,
      userId: user.id,
      redirectUri,
      codeChallenge: challenge,
      scope: SCOPE,
      expiresAt: new Date(Date.now() + CODE_TTL_MS),
    },
  })

  const url = new URL(redirectUri)
  url.searchParams.set('code', code)
  if (input?.state) url.searchParams.set('state', String(input.state))
  return { redirectUrl: url.toString(), clientName: client.clientName }
}

/** Client metadata for the consent screen (no secrets, public data only). */
export async function oauthClientInfo(_ctx: ApiCtx | null, clientId: string) {
  const client = await prisma.mcpClient.findUnique({ where: { clientId: String(clientId || '') } })
  if (!client) return null
  return { clientId: client.clientId, clientName: client.clientName }
}

export async function oauthToken(
  _ctx: ApiCtx | null,
  input: {
    grant_type?: string
    code?: string
    code_verifier?: string
    redirect_uri?: string
    client_id?: string
    refresh_token?: string
  },
) {
  const grant = String(input?.grant_type || '')

  if (grant === 'authorization_code') {
    const code = String(input?.code || '')
    const verifier = String(input?.code_verifier || '')
    const redirectUri = String(input?.redirect_uri || '')
    const clientId = String(input?.client_id || '')
    if (!code || !verifier || !clientId) throw new Error('invalid_request')

    const row = await prisma.mcpAuthCode.findUnique({ where: { codeHash: hashToken(code) } })
    if (!row || row.consumedAt || row.expiresAt < new Date()) throw new Error('invalid_grant')
    if (row.clientId !== clientId) throw new Error('invalid_grant')
    if (row.redirectUri !== redirectUri) throw new Error('invalid_grant')
    if (sha256b64url(verifier) !== row.codeChallenge) throw new Error('invalid_grant')

    await prisma.mcpAuthCode.update({ where: { id: row.id }, data: { consumedAt: new Date() } })
    const client = await prisma.mcpClient.findUnique({ where: { clientId } })
    return issueTokens({ userId: row.userId, clientId, clientName: client?.clientName ?? null })
  }

  if (grant === 'refresh_token') {
    const refresh = String(input?.refresh_token || '')
    if (!refresh) throw new Error('invalid_request')
    const row = await prisma.mcpToken.findUnique({ where: { tokenHash: hashToken(refresh) } })
    if (!row || row.kind !== 'refresh' || row.revokedAt) throw new Error('invalid_grant')
    if (row.expiresAt && row.expiresAt < new Date()) throw new Error('invalid_grant')
    if (input?.client_id && row.clientId && String(input.client_id) !== row.clientId) throw new Error('invalid_grant')
    await prisma.mcpToken.update({ where: { id: row.id }, data: { revokedAt: new Date() } })
    return issueTokens({ userId: row.userId, clientId: row.clientId, clientName: row.clientName })
  }

  throw new Error('unsupported_grant_type')
}

export async function oauthRevoke(_ctx: ApiCtx | null, input: { token?: string }) {
  const token = String(input?.token || '')
  if (!token) return { revoked: false }
  await prisma.mcpToken.updateMany({ where: { tokenHash: hashToken(token), revokedAt: null }, data: { revokedAt: new Date() } })
  return { revoked: true }
}

// ---------------------------------------------------------------------------
// Connected apps (Settings page) and personal access tokens
// ---------------------------------------------------------------------------

/** Origin (scheme + host + port) of a registered redirect URI, used to tell two
 *  different apps that share a display name apart. */
function redirectOrigin(uris: string[] | null | undefined): string | null {
  for (const uri of uris ?? []) {
    try {
      return new URL(uri).origin
    } catch {
      // ignore malformed entries
    }
  }
  return null
}

export async function listConnectedApps(ctx: ApiCtx | null) {
  const { user } = requireUserCtx(ctx)
  const rows = await prisma.mcpToken.findMany({
    where: { userId: user.id, revokedAt: null },
    orderBy: { createdAt: 'desc' },
  })
  const now = Date.now()
  const live = rows.filter((r) => !r.expiresAt || r.expiresAt.getTime() > now)
  // App identity for grouping is name + redirect origin, never the name alone:
  // agents like Manus register a new OAuth client per attempt (same name, same
  // callback), while two unrelated apps can share a display name (different
  // callbacks) and must stay separate rows.
  const clientIds = [...new Set(live.map((r) => r.clientId).filter((v): v is string => !!v))]
  const clients = clientIds.length
    ? await prisma.mcpClient.findMany({ where: { clientId: { in: clientIds } } })
    : []
  const originByClient = new Map<string, string | null>(
    clients.map((c) => [c.clientId, redirectOrigin(c.redirectUris)]),
  )
  type AppRow = {
    clientId: string | null
    clientIds: string[]
    origin: string | null
    tokenId: string | null
    clientName: string
    kind: 'app' | 'token'
    status: 'active' | 'idle'
    createdAt: string
    lastUsedAt: string | null
    expiresAt: string | null
    tokenCount: number
  }
  const apps = new Map<string, AppRow>()
  for (const r of live) {
    const name = (r.clientName || r.label || 'Connected app').trim()
    const origin = r.clientId ? originByClient.get(r.clientId) ?? null : null
    // A registered client with no callback we can read is grouped on its own id,
    // so an unknown connection is never merged with a same-named stranger.
    const key =
      r.kind === 'pat'
        ? `pat:${r.id}`
        : origin
          ? `app:${name.toLowerCase()}|${origin}`
          : `app:id:${r.clientId ?? r.id}`
    const existing = apps.get(key)
    if (existing) {
      if (r.clientId && !existing.clientIds.includes(r.clientId)) existing.clientIds.push(r.clientId)
      existing.tokenCount += 1
      if (r.lastUsedAt && (!existing.lastUsedAt || r.lastUsedAt.toISOString() > existing.lastUsedAt)) {
        existing.lastUsedAt = r.lastUsedAt.toISOString()
      }
      if (r.createdAt.toISOString() < existing.createdAt) existing.createdAt = r.createdAt.toISOString()
      continue
    }
    apps.set(key, {
      clientId: r.clientId,
      clientIds: r.clientId ? [r.clientId] : [],
      origin,
      tokenId: r.kind === 'pat' ? r.id : null,
      clientName: name,
      kind: r.kind === 'pat' ? 'token' : 'app',
      status: r.lastUsedAt ? 'active' : 'idle',
      createdAt: r.createdAt.toISOString(),
      lastUsedAt: r.lastUsedAt ? r.lastUsedAt.toISOString() : null,
      expiresAt: r.expiresAt ? r.expiresAt.toISOString() : null,
      tokenCount: 1,
    })
  }
  const calls = await prisma.mcpToolCall.findMany({ where: { userId: user.id }, orderBy: { createdAt: 'desc' }, take: 10 })
  return {
    apps: [...apps.values()],
    recentCalls: calls.map((c) => ({
      id: c.id,
      tool: c.tool,
      clientName: c.clientName,
      ok: c.ok,
      workspaceId: c.workspaceId,
      createdAt: c.createdAt.toISOString(),
    })),
  }
}

export async function revokeConnectedApp(ctx: ApiCtx | null, input: { clientId?: string | null; clientIds?: string[] | null; tokenId?: string | null }) {
  const { user } = requireUserCtx(ctx)
  const now = new Date()
  if (input?.tokenId) {
    await prisma.mcpToken.updateMany({ where: { id: String(input.tokenId), userId: user.id, revokedAt: null }, data: { revokedAt: now } })
    return { revoked: true }
  }
  const ids = Array.isArray(input?.clientIds) ? input!.clientIds!.map(String).filter(Boolean) : []
  if (input?.clientId) ids.push(String(input.clientId))
  if (ids.length) {
    await prisma.mcpToken.updateMany({ where: { userId: user.id, clientId: { in: ids }, revokedAt: null }, data: { revokedAt: now } })
    return { revoked: true }
  }
  throw new Error('Nothing to revoke')
}

export async function createPersonalToken(ctx: ApiCtx | null, input: { label?: string }) {
  const { user } = requireUserCtx(ctx)
  const label = String(input?.label || 'Personal token').slice(0, 80)
  const tokens = await issueTokens({ userId: user.id, clientId: null, clientName: label, kind: 'pat', label })
  return { token: tokens.access_token, label }
}

/** Audit row for every tool call (best effort: never fails the call). */
export async function recordToolCall(
  ctx: ApiCtx | null,
  input: { tool?: string; workspaceId?: string | null; ok?: boolean; detail?: string | null },
) {
  try {
    const { user } = requireUserCtx(ctx)
    await prisma.mcpToolCall.create({
      data: {
        userId: user.id,
        tool: String(input?.tool || 'unknown').slice(0, 80),
        workspaceId: input?.workspaceId ? String(input.workspaceId) : null,
        ok: input?.ok !== false,
        detail: input?.detail ? String(input.detail).slice(0, 500) : null,
      },
    })
  } catch {
    /* audit must never break a tool call */
  }
  return { ok: true }
}

/** Identity behind a bearer token (used by the MCP endpoint to reject bad tokens early). */
export async function whoami(ctx: ApiCtx | null) {
  const { user } = requireUserCtx(ctx)
  return { email: user.email, name: user.displayName, isAdmin: user.isAdmin }
}

export const mcpHandlers: Record<string, Handler> = {
  whoami: whoami as unknown as Handler,
  oauthRegister: oauthRegister as unknown as Handler,
  oauthAuthorize: oauthAuthorize as unknown as Handler,
  oauthClientInfo: oauthClientInfo as unknown as Handler,
  oauthToken: oauthToken as unknown as Handler,
  oauthRevoke: oauthRevoke as unknown as Handler,
  listConnectedApps: listConnectedApps as unknown as Handler,
  revokeConnectedApp: revokeConnectedApp as unknown as Handler,
  createPersonalToken: createPersonalToken as unknown as Handler,
  recordToolCall: recordToolCall as unknown as Handler,
}
