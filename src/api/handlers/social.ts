import { prisma } from '@/lib/prisma'
import { logAudit } from '../audit'
import { encryptToken } from '@/lib/crypto'
import { ipAllowed } from '@/lib/action-rate-limit'
import { blueskyPublisher } from '@/lib/publishing/bluesky'
import type { ApiCtx } from '../context'
import { assertWorkspaceWritable, requireUserCtx, requireWorkspaceAccessCtx } from '../guards'
import type { Handler } from '../rpc'
import { isAdminUser } from './admin'

/** Platform-owner config: which provider serves each network. Users never see it. */
const PLATFORM_KEY = 'publishing.platforms'
const PROVIDERS: Record<string, { id: string; name: string; implemented: boolean }[]> = {
  bluesky: [{ id: 'native', name: 'Native (AT Protocol OAuth)', implemented: true }, { id: 'postiz', name: 'Postiz', implemented: false }, { id: 'uploadpost', name: 'Upload-Post', implemented: true }],
  mastodon: [{ id: 'native', name: 'Native (Mastodon OAuth)', implemented: true }, { id: 'uploadpost', name: 'Upload-Post', implemented: true }],
  discord: [{ id: 'native', name: 'Native (Discord bot)', implemented: true }],
  slack: [{ id: 'native', name: 'Native (Slack incoming webhook)', implemented: true }],
  linkedin: [{ id: 'native', name: 'Native (LinkedIn OAuth)', implemented: true }, { id: 'uploadpost', name: 'Upload-Post', implemented: true }],
  x: [{ id: 'native', name: 'Native (X OAuth 2.0)', implemented: true }, { id: 'uploadpost', name: 'Upload-Post', implemented: true }],
  telegram: [{ id: 'native', name: 'Native (Telegram bot)', implemented: true }, { id: 'uploadpost', name: 'Upload-Post', implemented: true }],
  linkedin_page: [{ id: 'postiz', name: 'Postiz (LinkedIn Page)', implemented: true }, { id: 'uploadpost', name: 'Upload-Post (LinkedIn Page)', implemented: true }],
  facebook: [{ id: 'meta', name: 'Meta Graph API', implemented: false }, { id: 'postiz', name: 'Postiz', implemented: false }, { id: 'uploadpost', name: 'Upload-Post', implemented: true }],
  instagram: [{ id: 'meta', name: 'Meta Graph API', implemented: false }, { id: 'postiz', name: 'Postiz', implemented: false }, { id: 'uploadpost', name: 'Upload-Post', implemented: true }],
  tiktok: [{ id: 'uploadpost', name: 'Upload-Post', implemented: true }],
  reddit: [{ id: 'uploadpost', name: 'Upload-Post', implemented: true }],
  twitch: [{ id: 'uploadpost', name: 'Upload-Post', implemented: true }],
  wordpress: [{ id: 'uploadpost', name: 'Upload-Post', implemented: true }],
  hashnode: [{ id: 'uploadpost', name: 'Upload-Post', implemented: true }],
  devto: [{ id: 'uploadpost', name: 'Upload-Post', implemented: true }],
  lemmy: [{ id: 'uploadpost', name: 'Upload-Post', implemented: true }],
  // Owner keeps Google closed until he says otherwise; the card stays visible but inactive.
  google_business: [{ id: 'uploadpost', name: 'Upload-Post', implemented: false }],
  threads: [{ id: 'uploadpost', name: 'Upload-Post', implemented: true }],
  youtube: [{ id: 'uploadpost', name: 'Upload-Post', implemented: true }],
  pinterest: [{ id: 'uploadpost', name: 'Upload-Post', implemented: true }],
}
type PlatformCfg = Record<string, { provider: string; enabled: boolean }>

export async function loadPlatformCfg(): Promise<PlatformCfg> {
  const row = await prisma.systemSetting.findUnique({ where: { key: PLATFORM_KEY } })
  const saved = (row?.value ?? {}) as PlatformCfg
  const out: PlatformCfg = {}
  for (const n of Object.keys(PROVIDERS)) {
    const impl = PROVIDERS[n].find((p) => p.implemented)
    out[n] = { provider: saved[n]?.provider ?? impl?.id ?? PROVIDERS[n][0].id, enabled: saved[n]?.enabled ?? !!impl }
  }
  return out
}

async function requirePlatformOwner(ctx: ApiCtx | null) {
  const userId = requireUserCtx(ctx).user.id
  if (!(await isAdminUser(userId))) throw new Error('Forbidden')
  return userId
}

export async function getPlatformPublishing(ctx: ApiCtx | null) {
  await requirePlatformOwner(ctx)
  const cfg = await loadPlatformCfg()
  return Object.keys(PROVIDERS).map((n) => ({ network: n, ...cfg[n], providers: PROVIDERS[n] }))
}

export async function setPlatformPublishing(ctx: ApiCtx | null, network: string, input: { provider: string; enabled: boolean }) {
  const ownerId = await requirePlatformOwner(ctx)
  const prov = PROVIDERS[String(network)]?.find((p) => p.id === String(input?.provider))
  if (!prov) throw new Error('Unknown provider')
  if (input.enabled && !prov.implemented) throw new Error('This provider is coming soon')
  const cfg = await loadPlatformCfg()
  cfg[network] = { provider: prov.id, enabled: !!input.enabled }
  await prisma.systemSetting.upsert({
    where: { key: PLATFORM_KEY },
    update: { value: cfg },
    create: { key: PLATFORM_KEY, value: cfg, type: 'json', description: 'Platform-owner publishing provider per network' },
  })
  await logAudit({
    adminId: ownerId,
    action: 'set_platform_publishing',
    targetType: 'system_setting',
    targetId: PLATFORM_KEY,
    metadata: { network, provider: prov.id, enabled: !!input.enabled },
  })
}

const MAX_TEXT = 3000

/**
 * Social accounts belong to the WORKSPACE, not to the person who connected them.
 * Any member can see the workspace's connections; only an admin or manager can
 * connect, disconnect or schedule. Nothing here is global or per-person, so one
 * workspace's accounts never appear in another workspace.
 */
async function meAndRole(ctx: ApiCtx | null, workspaceId: string) {
  const { permissions } = await requireWorkspaceAccessCtx(ctx, workspaceId, 'any')
  return { userId: requireUserCtx(ctx).user.id, canManage: permissions.includes('channels') }
}

export async function getSocialState(ctx: ApiCtx | null, workspaceId: string) {
  const { canManage } = await meAndRole(ctx, workspaceId)
  const platform = await loadPlatformCfg()
  const { chatCreds } = await import('@/lib/publishing/chatwebhooks')
  const { discordBotCreds } = await import('@/lib/publishing/discord')
  const [dOk, sOk] = await Promise.all([discordBotCreds(), chatCreds('slack')])
  const { linkedinCreds } = await import('@/lib/publishing/linkedin')
  const liOk = !!(await linkedinCreds())
  const { xCreds } = await import('@/lib/publishing/x')
  const xOk = !!(await xCreds())
  const { telegramCreds } = await import('@/lib/publishing/telegram')
  const tgOk = !!(await telegramCreds())
  const { postizCreds } = await import('@/lib/publishing/postiz')
  const lpOk = !!(await postizCreds())
  const [accounts, jobs] = await Promise.all([
    prisma.socialAccount.findMany({ where: { workspaceId }, orderBy: { createdAt: 'asc' } }),
    prisma.publishJob.findMany({ where: { workspaceId }, orderBy: { createdAt: 'desc' }, take: 20 }),
  ])
  const { channelPublishBlockReason } = await import('@/lib/billing/channels')
  // native = the provider can work without Upload-Post when it has its own credentials.
  const NETWORKS: { id: string; name: string; native: boolean }[] = [
    { id: 'bluesky', name: 'Bluesky', native: true },
    { id: 'mastodon', name: 'Mastodon', native: true },
    { id: 'discord', name: 'Discord', native: !!dOk },
    { id: 'slack', name: 'Slack', native: !!sOk },
    { id: 'linkedin', name: 'LinkedIn', native: liOk },
    { id: 'x', name: 'X', native: xOk },
    { id: 'telegram', name: 'Telegram', native: tgOk },
    { id: 'linkedin_page', name: 'LinkedIn Page', native: lpOk },
    { id: 'facebook', name: 'Facebook', native: false },
    { id: 'instagram', name: 'Instagram', native: false },
    { id: 'tiktok', name: 'TikTok', native: false },
    { id: 'threads', name: 'Threads', native: false },
    { id: 'youtube', name: 'YouTube', native: false },
    { id: 'pinterest', name: 'Pinterest', native: false },
    { id: 'reddit', name: 'Reddit', native: false },
    { id: 'twitch', name: 'Twitch', native: false },
    { id: 'wordpress', name: 'WordPress', native: false },
    { id: 'hashnode', name: 'Hashnode', native: false },
    { id: 'devto', name: 'DEV Community', native: false },
    { id: 'lemmy', name: 'Lemmy', native: false },
    // Google stays closed until the owner turns it on.
    { id: 'google_business', name: 'Google Business Profile', native: false },
    // Upload-Post offers WhatsApp as an inbox, not a publishing destination.
    { id: 'whatsapp', name: 'WhatsApp', native: false },
  ]
  const publishBlocks = await Promise.all(accounts.map((a) => channelPublishBlockReason(a).catch(() => null)))
  const { uploadPostCreds } = await import('@/lib/publishing/uploadpost')
  const upOk = !!(await uploadPostCreds())
  const okFor = (id: string, nativeOk: boolean): boolean => {
    const c = platform[id]
    if (c && c.enabled === false) return false
    if (c?.provider === 'uploadpost') return upOk
    return nativeOk
  }
  return {
    canManage,
    // A network is connectable when its configured provider can actually publish:
    // Upload-Post needs only the platform key, native providers need their own creds.
    networks: NETWORKS.map((n) => ({
      id: n.id,
      name: n.name,
      available: okFor(n.id, n.native),
      via: platform[n.id]?.provider === 'uploadpost' ? 'uploadpost' : 'native',
    })),
    accounts: accounts.map((a, i) => ({ id: a.id, network: a.network, handle: a.handle, status: a.status, paidUntil: a.paidUntil ? a.paidUntil.toISOString() : null, publishBlock: publishBlocks[i] })),
    jobs: jobs.map((j) => ({
      id: j.id, text: j.text, accountId: j.accountId, status: j.status, error: j.error,
      scheduledFor: j.scheduledFor.toISOString(), externalUrl: j.externalUrl,
    })),
  }
}

export async function connectBluesky(ctx: ApiCtx | null, workspaceId: string, handle: string, appPassword: string) {
  const { userId, canManage } = await meAndRole(ctx, workspaceId)
  if (!canManage) throw new Error('Forbidden')
  await assertWorkspaceWritable(ctx, workspaceId)
  const h = String(handle ?? '').trim().replace(/^@/, '').toLowerCase().slice(0, 253)
  const pw = String(appPassword ?? '').trim().slice(0, 100)
  if (!h || !pw) throw new Error('Handle and app password are required')
  const check = await blueskyPublisher.check({ handle: h, appPassword: pw })
  if (!check.ok) throw new Error(check.error || 'Could not connect')
  const { channelConnectPaidUntil, consumeChannelPassCredit } = await import('@/lib/billing/channels')
  if ((await channelConnectPaidUntil(workspaceId, 'bluesky')) === null) throw new Error('paywall:bluesky')
  const creditPaidUntil = await consumeChannelPassCredit(workspaceId, 'bluesky')
  const pass = creditPaidUntil ? { paidUntil: creditPaidUntil } : {}
  const acc = await prisma.socialAccount.upsert({
    where: { workspaceId_network_handle: { workspaceId, network: 'bluesky', handle: h } },
    create: { userId, workspaceId, network: 'bluesky', handle: h, secretEnc: encryptToken(JSON.stringify({ appPassword: pw })), ...pass },
    update: { secretEnc: encryptToken(JSON.stringify({ appPassword: pw })), status: 'active', ...pass },
  })
  return { id: acc.id }
}

export async function disconnectAccount(ctx: ApiCtx | null, workspaceId: string, accountId: string) {
  const { canManage } = await meAndRole(ctx, workspaceId)
  if (!canManage) throw new Error('Forbidden')
  await assertWorkspaceWritable(ctx, workspaceId)
  // Preserve a paid channel pass across disconnect: park the remaining
  // entitlement as a ChannelPassCredit so reconnecting this network does not
  // charge the workspace again.
  const acc = await prisma.socialAccount.findFirst({ where: { id: String(accountId), workspaceId }, select: { network: true, paidUntil: true, secretEnc: true } })
  // Upload-Post backed channel: drop the platform from the workspace profile so
  // the provider stops publishing for a channel the customer removed, and a
  // later reconnect starts from a clean link.
  if (acc?.secretEnc) {
    try {
      const { decryptToken } = await import('@/lib/crypto')
      const secret = JSON.parse(decryptToken(acc.secretEnc) || '{}') as { uploadpost?: boolean; user?: string; platform?: string }
      if (secret.uploadpost && secret.user && secret.platform) {
        const { uploadPostCreds, disconnectPlatform } = await import('@/lib/publishing/uploadpost')
        const creds = await uploadPostCreds()
        if (creds) await disconnectPlatform({ apiKey: creds.apiKey, user: secret.user }, secret.platform)
      }
    } catch (e) {
      console.error('[uploadpost] channel disconnect failed', e instanceof Error ? e.message : e)
    }
  }
  // Postiz-backed channel: free its Postiz slot first (the account row carries the integration id).
  if (acc?.network === 'linkedin_page') {
    const { releasePostizSlotIfAny } = await import('@/lib/billing/channels')
    await releasePostizSlotIfAny(String(accountId))
  }
  await prisma.socialAccount.deleteMany({ where: { id: String(accountId), workspaceId } })
  if (acc?.paidUntil && acc.paidUntil > new Date()) {
    await prisma.channelPassCredit.upsert({
      where: { workspaceId_network: { workspaceId, network: acc.network } },
      create: { workspaceId, network: acc.network, paidUntil: acc.paidUntil },
      update: { paidUntil: acc.paidUntil },
    }).catch(() => {})
  }
}

export async function scheduleSocialPost(ctx: ApiCtx | null, workspaceId: string, input: { accountId: string; text: string; scheduledFor: string; mediaUrls?: string[]; contentId?: string; options?: { firstComment?: string; story?: boolean; settings?: Record<string, unknown> } }) {
  const { userId, canManage } = await meAndRole(ctx, workspaceId)
  if (!canManage) throw new Error('Forbidden')
  await assertWorkspaceWritable(ctx, workspaceId)
  const text = String(input?.text ?? '').trim()
  if (!text) throw new Error('Post text is required')
  if (text.length > MAX_TEXT) throw new Error('Post text is too long')
  const when = new Date(input?.scheduledFor)
  if (Number.isNaN(when.getTime())) throw new Error('Invalid date')
  const acc = await prisma.socialAccount.findFirst({ where: { id: String(input?.accountId), workspaceId, status: 'active' } })
  if (!acc) throw new Error('Connect an account first')
  if (!(await loadPlatformCfg())[acc.network]?.enabled) throw new Error('Publishing is temporarily unavailable')
  const mediaUrls = (Array.isArray(input?.mediaUrls) ? input.mediaUrls : []).map(String).slice(0, 4)
  for (const u of mediaUrls) {
    const m = /^\/uploads\/([A-Za-z0-9._-]+)$/.exec(u)
    if (!m) throw new Error('Invalid media')
    const owned = await prisma.mediaFile.findFirst({ where: { storedName: m[1], userId }, select: { id: true } })
    if (!owned) throw new Error('Invalid media')
  }
  let contentId: string | null = null
  if (input?.contentId) {
    const c = await prisma.content.findFirst({ where: { id: String(input.contentId), workspaceId }, select: { id: true } })
    if (!c) throw new Error('Content not found')
    contentId = c.id
  }
  const firstComment = String(input?.options?.firstComment ?? '').trim().slice(0, 1000)
  const story = input?.options?.story === true && (acc.network === 'instagram' || acc.network === 'facebook')
  if (story && mediaUrls.length === 0) throw new Error('A Story needs a photo or video')
  const { cleanSettings } = await import('@/lib/platform-settings')
  const settings = cleanSettings(acc.network, input?.options?.settings)
  const hasSettings = Object.keys(settings).length > 0
  const options = firstComment || story || hasSettings ? { ...(firstComment ? { firstComment } : {}), ...(story ? { story: true } : {}), ...(hasSettings ? { settings } : {}) } : undefined
  if (!ipAllowed('publish', userId, 40, 10 * 60 * 1000)) throw new Error('Too many publish requests, try again shortly')
  const job = await prisma.publishJob.create({
    data: { workspaceId, provider: acc.network, accountId: acc.id, text, mediaUrls, scheduledFor: when, createdBy: userId, contentId, ...(options ? { options } : {}) },
  })
  if (contentId && when.getTime() > Date.now() + 60_000) {
    await prisma.content.updateMany({ where: { id: contentId, workspaceId }, data: { status: 'scheduled', plannedAt: when, platform: acc.network, platforms: [acc.network] } })
  }
  return { id: job.id }
}

export async function cancelSocialJob(ctx: ApiCtx | null, workspaceId: string, jobId: string) {
  const { canManage } = await meAndRole(ctx, workspaceId)
  if (!canManage) throw new Error('Forbidden')
  await assertWorkspaceWritable(ctx, workspaceId)
  await prisma.publishJob.updateMany({ where: { id: String(jobId), workspaceId, status: { in: ['queued', 'failed'] } }, data: { status: 'canceled' } })
}

export async function retrySocialJob(ctx: ApiCtx | null, workspaceId: string, jobId: string) {
  const { canManage } = await meAndRole(ctx, workspaceId)
  if (!canManage) throw new Error('Forbidden')
  await assertWorkspaceWritable(ctx, workspaceId)
  await prisma.publishJob.updateMany({ where: { id: String(jobId), workspaceId, status: 'failed' }, data: { status: 'queued', attempts: 0, error: null, scheduledFor: new Date() } })
}

/** Facebook publishes to a Page: list the profile's pages and the one currently chosen. */
export async function getFacebookPage(ctx: ApiCtx | null, workspaceId: string) {
  const { canManage } = await meAndRole(ctx, workspaceId)
  if (!canManage) throw new Error('Forbidden')
  const { uploadPostConfig, uploadPostServes } = await import('@/lib/publishing/uploadpost-connect')
  if (!(await uploadPostServes('facebook'))) return { served: false, pages: [], selectedPageId: null, selectedPageName: null }
  const cfg = await uploadPostConfig(workspaceId, 'facebook')
  if (!cfg) return { served: false, pages: [], selectedPageId: null, selectedPageName: null }
  const { listFacebookPages } = await import('@/lib/publishing/uploadpost')
  const r = await listFacebookPages(cfg)
  return { served: true, ...r }
}

export async function setFacebookPage(ctx: ApiCtx | null, workspaceId: string, pageId: string) {
  const { canManage } = await meAndRole(ctx, workspaceId)
  if (!canManage) throw new Error('Forbidden')
  await assertWorkspaceWritable(ctx, workspaceId)
  const { uploadPostConfig } = await import('@/lib/publishing/uploadpost-connect')
  const cfg = await uploadPostConfig(workspaceId, 'facebook')
  if (!cfg) throw new Error('Upload-Post is not configured')
  const { setFacebookPage: setPage, listFacebookPages } = await import('@/lib/publishing/uploadpost')
  await setPage(cfg, String(pageId))
  const r = await listFacebookPages(cfg)
  return { selectedPageId: r.selectedPageId, selectedPageName: r.selectedPageName }
}

/** LinkedIn through Upload-Post posts as the member unless one Page is pinned. */
async function linkedinCfg(workspaceId: string) {
  const { uploadPostConfig, uploadPostServes } = await import('@/lib/publishing/uploadpost-connect')
  if (!(await uploadPostServes('linkedin'))) return null
  // Only accounts connected through Upload-Post have a provider side page to pin.
  const acc = await prisma.socialAccount.findFirst({ where: { workspaceId, network: 'linkedin', status: 'active', externalId: { startsWith: 'ws_' } }, select: { id: true } })
  if (!acc) return null
  return uploadPostConfig(workspaceId, 'linkedin')
}

export async function getLinkedinPage(ctx: ApiCtx | null, workspaceId: string) {
  const { canManage } = await meAndRole(ctx, workspaceId)
  if (!canManage) throw new Error('Forbidden')
  const none = { served: false, pages: [] as { id: string; name: string }[], selectedPageId: null as string | null, selectedPageName: null as string | null }
  const cfg = await linkedinCfg(String(workspaceId))
  if (!cfg) return none
  const { listLinkedinPages } = await import('@/lib/publishing/uploadpost')
  try {
    return { served: true, ...(await listLinkedinPages(cfg)) }
  } catch {
    return none
  }
}

export async function setLinkedinPage(ctx: ApiCtx | null, workspaceId: string, pageId: string | null) {
  const { canManage } = await meAndRole(ctx, workspaceId)
  if (!canManage) throw new Error('Forbidden')
  await assertWorkspaceWritable(ctx, workspaceId)
  const cfg = await linkedinCfg(String(workspaceId))
  if (!cfg) throw new Error('LinkedIn is not connected through Upload-Post for this workspace')
  const { setLinkedinPage: setPage, listLinkedinPages } = await import('@/lib/publishing/uploadpost')
  await setPage(cfg, pageId ? String(pageId) : null)
  const r = await listLinkedinPages(cfg)
  return { selectedPageId: r.selectedPageId, selectedPageName: r.selectedPageName }
}

export const socialHandlers: Record<string, Handler> = {
  getSocialState: getSocialState as unknown as Handler,
  getPlatformPublishing: getPlatformPublishing as unknown as Handler,
  setPlatformPublishing: setPlatformPublishing as unknown as Handler,
  connectBluesky: connectBluesky as unknown as Handler,
  disconnectAccount: disconnectAccount as unknown as Handler,
  scheduleSocialPost: scheduleSocialPost as unknown as Handler,
  cancelSocialJob: cancelSocialJob as unknown as Handler,
  retrySocialJob: retrySocialJob as unknown as Handler,
  getFacebookPage: getFacebookPage as unknown as Handler,
  setFacebookPage: setFacebookPage as unknown as Handler,
  getLinkedinPage: getLinkedinPage as unknown as Handler,
  setLinkedinPage: setLinkedinPage as unknown as Handler,
}
