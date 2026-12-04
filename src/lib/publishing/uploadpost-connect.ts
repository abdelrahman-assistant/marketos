import crypto from 'crypto'
import { prisma } from '@/lib/prisma'
import { uploadPostCreds, ensureProfile, connectUrl, getProfile } from './uploadpost'
import type { ProviderConfig } from './types'

/**
 * Upload-Post connect plumbing.
 *
 * One Upload-Post profile per MarketOS workspace, named `ws_<id>` so it is stable
 * and readable in their dashboard. The client connects their own accounts through
 * a single-use 48h JWT page; we only ever learn the platform handle, never a token.
 */

const STATE_KIND = 'uploadpost-state'

/** MarketOS network id -> Upload-Post platform id. */
export const UPLOADPOST_PLATFORMS: Record<string, string> = {
  instagram: 'instagram',
  facebook: 'facebook',
  tiktok: 'tiktok',
  linkedin: 'linkedin',
  linkedin_page: 'linkedin',
  x: 'x',
  threads: 'threads',
  youtube: 'youtube',
  pinterest: 'pinterest',
  bluesky: 'bluesky',
  telegram: 'telegram',
  mastodon: 'mastodon',
  reddit: 'reddit',
  twitch: 'twitch',
  wordpress: 'wordpress',
  hashnode: 'hashnode',
  devto: 'devto',
  lemmy: 'lemmy',
  google_business: 'google_business',
}

export function uploadPostPlatformFor(network: string): string | null {
  return UPLOADPOST_PLATFORMS[String(network || '').toLowerCase()] ?? null
}

export function profileNameForWorkspace(workspaceId: string): string {
  return `ws_${String(workspaceId).replace(/-/g, '').slice(0, 20)}`
}

/** The workspace publishes through Upload-Post for this network, and the platform key exists. */
export async function uploadPostServes(network: string): Promise<boolean> {
  if (!uploadPostPlatformFor(network)) return false
  const { loadPlatformCfg } = await import('@/api/handlers/social')
  const cfg = await loadPlatformCfg()
  if (cfg[network]?.provider !== 'uploadpost') return false
  if (cfg[network]?.enabled === false) return false
  return !!(await uploadPostCreds())
}

/** Connection config for a workspace + network. */
export async function uploadPostConfig(workspaceId: string, network: string): Promise<ProviderConfig | null> {
  const creds = await uploadPostCreds()
  if (!creds) return null
  const platform = uploadPostPlatformFor(network)
  if (!platform) return null
  return { apiKey: creds.apiKey, user: profileNameForWorkspace(workspaceId), platform }
}

/**
 * Create the profile if needed and mint a branded, single-use connect page for one
 * platform. `extra` is stored with the state so the callback knows who is connecting.
 */
export async function beginUploadPostConnect(input: {
  workspaceId: string
  network: string
  redirectUrl: string
  workspaceName?: string
  logoUrl?: string
  extra?: Record<string, unknown>
}): Promise<string> {
  const cfg = await uploadPostConfig(input.workspaceId, input.network)
  if (!cfg) throw new Error('Upload-Post is not configured')
  await ensureProfile(cfg, input.workspaceName)
  const state = crypto.randomBytes(18).toString('hex')
  await prisma.oauthKv.create({
    data: {
      kind: STATE_KIND,
      key: state,
      value: JSON.stringify({
        w: input.workspaceId,
        n: input.network,
        p: cfg.platform,
        u: cfg.user,
        ...(input.extra || {}),
      }),
      expiresAt: new Date(Date.now() + 55 * 60_000),
    },
  })
  const sep = input.redirectUrl.includes('?') ? '&' : '?'
  return connectUrl(cfg, `${input.redirectUrl}${sep}state=${state}`, {
    platforms: [String(cfg.platform)],
    title: 'MarketOS',
    description: input.workspaceName ? `${input.workspaceName}` : undefined,
    logoUrl: input.logoUrl,
    // After the account is connected the page shows one button; make it say where it goes.
    redirectButtonText: 'Return to MarketOS',
  })
}

export type UploadPostState = { w: string; n: string; p: string; u: string; r?: string; k?: string; [k: string]: unknown }

/** Read and burn a state row. Returns null when it is unknown or expired. */
export async function takeUploadPostState(state: string): Promise<UploadPostState | null> {
  if (!/^[a-f0-9]{36}$/.test(String(state || ''))) return null
  const row = await prisma.oauthKv.findUnique({ where: { kind_key: { kind: STATE_KIND, key: state } } })
  await prisma.oauthKv.deleteMany({ where: { kind: STATE_KIND, key: state } })
  if (!row || (row.expiresAt && row.expiresAt < new Date())) return null
  try {
    return JSON.parse(row.value) as UploadPostState
  } catch {
    return null
  }
}

/**
 * Confirm the platform really is connected on that profile (the redirect query is
 * forgeable, the provider's own answer is not) and return the handle.
 */
export async function confirmUploadPostPlatform(st: UploadPostState): Promise<string> {
  const cfg = await uploadPostConfig(st.w, st.n)
  if (!cfg) throw new Error('Upload-Post is not configured')
  const profile = await getProfile(cfg)
  const account = profile.social_accounts?.[st.p]
  if (!account) throw new Error(`No ${st.p} account was connected`)
  if (account.reauth_required) throw new Error(`${st.p} needs to be connected again`)
  const handle = String(account.handle || account.username || account.display_name || '').trim()
  return handle.slice(0, 100) || st.p
}
