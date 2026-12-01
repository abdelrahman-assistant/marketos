'use server'

import { rpc, rpcPublic } from '@/lib/api-client'
import { safe, type ActionResult } from '@/lib/action-result'

export type ConnectedApps = {
  apps: {
    clientId: string | null
    clientIds: string[]
    origin: string | null
    tokenId: string | null
    clientName: string
    kind: 'app' | 'token'
    status: 'active' | 'idle'
    tokenCount: number
    createdAt: string
    lastUsedAt: string | null
    expiresAt: string | null
  }[]
  recentCalls: {
    id: string
    tool: string
    clientName: string | null
    ok: boolean
    workspaceId: string | null
    createdAt: string
  }[]
}

export async function getConnectedApps(): Promise<ActionResult<ConnectedApps>> {
  return safe(() => rpc<ConnectedApps>('mcp', 'listConnectedApps'))
}

export async function revokeConnectedApp(input: {
  clientId?: string | null
  clientIds?: string[] | null
  tokenId?: string | null
}): Promise<ActionResult<null>> {
  return safe(async () => { await rpc('mcp', 'revokeConnectedApp', input); return null })
}

export async function createPersonalToken(label: string): Promise<ActionResult<{ token: string; label: string }>> {
  return safe(() => rpc<{ token: string; label: string }>('mcp', 'createPersonalToken', { label }))
}

/** Consent screen: exchange the authenticated session for a one-time OAuth code. */
export async function approveMcpConnection(input: {
  client_id: string
  redirect_uri: string
  code_challenge: string
  code_challenge_method: string
  state?: string
  scope?: string
}): Promise<ActionResult<{ redirectUrl: string }>> {
  return safe(() => rpc<{ redirectUrl: string }>('mcp', 'oauthAuthorize', input))
}

export async function getMcpClientInfo(clientId: string): Promise<ActionResult<{ clientId: string; clientName: string } | null>> {
  return safe(() => rpcPublic<{ clientId: string; clientName: string } | null>('mcp', 'oauthClientInfo', clientId))
}
