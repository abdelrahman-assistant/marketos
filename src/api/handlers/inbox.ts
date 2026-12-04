import { prisma } from '@/lib/prisma'
import type { ApiCtx } from '../context'
import { assertWorkspaceWritable, requireUserCtx, requireWorkspaceAccessCtx } from '../guards'
import type { Handler } from '../rpc'

export interface InboxEntry {
  id: string
  platform: string
  postTitle: string | null
  platformPostId: string | null
  author: string | null
  text: string
  postedAt: string | null
  status: 'open' | 'progress' | 'done'
  unread: boolean
  canPrivateReply: boolean
  assignedTo: string | null
  replyText: string | null
  repliedAt: string | null
  hidden: boolean
  liked: boolean
  pinned: boolean
}

export interface InboxState {
  items: InboxEntry[]
  assignees: Array<{ userId: string; name: string }>
  meId: string
  canReply: boolean
  counts: { open: number; progress: number; done: number; mine: number; unread: number }
  notice: string | null
  syncedAt: string | null
  coverage: SyncCoverage | null
  /** True while a background sync is running, so the client can ask again. */
  syncing?: boolean
}

const SYNC_GAP_MS = 20 * 1000
const lastSync = new Map<string, number>()
const lastCoverage = new Map<string, SyncCoverage>()
const MAX_REPLY = 1500
const POSTID_KIND = 'uploadpost-postid'

export async function cfgFor(workspaceId: string) {
  const up = await import('@/lib/publishing/uploadpost')
  const conn = await import('@/lib/publishing/uploadpost-connect')
  const creds = await up.uploadPostCreds()
  if (!creds) return null
  return { up, cfg: { apiKey: creds.apiKey, user: conn.profileNameForWorkspace(workspaceId), platform: '' } }
}

/** The platform's own post id for a job we published through Upload-Post. Cached in oauth_kv. */
export async function platformPostId(
  c: NonNullable<Awaited<ReturnType<typeof cfgFor>>>,
  jobId: string,
  externalId: string,
  platform: string,
): Promise<string | null> {
  const hit = await prisma.oauthKv.findUnique({ where: { kind_key: { kind: POSTID_KIND, key: jobId } } })
  if (hit?.value) return hit.value
  let id: string | null = null
  try {
    const r = await c.up.postAnalyticsByRequest(c.cfg, externalId, platform)
    id = r?.platformPostId ?? null
    if (!id) {
      const st = await c.up.uploadStatus(c.cfg, { jobId: externalId }).catch(() => null)
      id = st?.results?.[platform]?.post_id ?? null
    }
  } catch {
    id = null
  }
  if (id) await prisma.oauthKv.upsert({ where: { kind_key: { kind: POSTID_KIND, key: jobId } }, create: { kind: POSTID_KIND, key: jobId, value: id }, update: { value: id } })
  return id
}

/** What the last sync looked at, so the page can say which posts are covered. */
export interface SyncCoverage { posts: number; platforms: string[] }

/**
 * Pull new comments of the most recent published posts: the ones MarketOS published and
 * anything Upload-Post's own history lists for this profile. Local status, assignment and
 * replies are never overwritten. Posts made directly in the app are not visible to us.
 */
export async function syncComments(workspaceId: string): Promise<{ notice: string | null; syncedAt: string | null; coverage: SyncCoverage }> {
  const c = await cfgFor(workspaceId)
  const none: SyncCoverage = { posts: 0, platforms: [] }
  if (!c) return { notice: null, syncedAt: null, coverage: none }
  const since = new Date(Date.now() - 30 * 24 * 3600 * 1000)
  const { uploadPostAccountIds } = await import('@/lib/publishing/up-jobs')
  const jobs = await prisma.publishJob.findMany({
    where: { workspaceId, accountId: { in: await uploadPostAccountIds(workspaceId) }, status: 'published', externalId: { not: null }, publishedAt: { gte: since } },
    orderBy: { publishedAt: 'desc' },
    take: 12,
    select: { id: true, text: true, externalId: true, contentId: true },
  })
  const contents = jobs.length ? await prisma.content.findMany({ where: { id: { in: jobs.map((j) => j.contentId).filter((x): x is string => !!x) } }, select: { id: true, title: true, platform: true } }) : []
  const byContent = new Map(contents.map((x) => [x.id, x]))
  const targets = new Map<string, { platform: string; pid: string; jobId: string | null; title: string | null }>()
  const cp = c.up.COMMENT_PLATFORMS as readonly string[]
  // 1. Upload-Post's own history for this profile (covers posts sent outside MarketOS too).
  try {
    for (const h of await c.up.recentUploads(c.cfg, 40)) {
      if (!cp.includes(h.platform)) continue
      if (h.at && new Date(h.at) < since) continue
      targets.set(`${h.platform}:${h.platformPostId}`, { platform: h.platform, pid: h.platformPostId, jobId: null, title: h.title || null })
    }
  } catch {
    /* fall back to our own jobs */
  }
  // 1b. The platform's own list of recent posts, so posts made directly in the app are covered too.
  try {
    const { prisma: db } = await import('@/lib/prisma')
    const accs = await db.socialAccount.findMany({ where: { workspaceId, status: 'active', externalId: { startsWith: 'ws_' }, network: { in: [...cp] } }, select: { network: true } })
    for (const a of accs) {
      const platform = c.up.platformFromNetwork(a.network)
      if (!platform || !cp.includes(platform)) continue
      try {
        for (const m of await c.up.listMedia(c.cfg, platform, 10)) {
          if (m.at && new Date(m.at) < since) continue
          const key = `${platform}:${m.id}`
          if (!targets.has(key)) targets.set(key, { platform, pid: m.id, jobId: null, title: m.caption || null })
        }
      } catch {
        /* one platform failing must not hide the rest */
      }
    }
  } catch {
    /* media listing is best effort */
  }
  // 2. Jobs MarketOS knows about.
  await mapLimit(jobs, 6, async (j) => {
    const content = j.contentId ? byContent.get(j.contentId) : undefined
    const platform = c.up.platformFromNetwork(content?.platform || '')
    if (!platform || !cp.includes(platform)) return
    const pid = await platformPostId(c, j.id, String(j.externalId), platform).catch(() => null)
    if (!pid) return
    const title = (content?.title || j.text || '').replace(/\s+/g, ' ').trim().slice(0, 90) || null
    const key = `${platform}:${pid}`
    const prev = targets.get(key)
    targets.set(key, { platform, pid, jobId: j.id, title: title || prev?.title || null })
  })
  let notice: string | null = null
  const list = [...targets.values()].slice(0, 30)
  const notices = await mapLimit(list, 6, async (t) => {
    try {
      const comments = await c.up.listPostComments(c.cfg, t.platform, t.pid, 50)
      await Promise.all(comments.map((cm) => prisma.inboxItem.upsert({
        where: { workspaceId_platform_externalId: { workspaceId, platform: t.platform, externalId: cm.id } },
        create: { workspaceId, kind: 'comment', platform: t.platform, jobId: t.jobId, platformPostId: t.pid, postTitle: t.title, externalId: cm.id, authorName: cm.author, text: cm.text, postedAt: cm.at ? new Date(cm.at) : null },
        update: { ...(cm.author ? { authorName: cm.author } : {}), ...(cm.at ? { postedAt: new Date(cm.at) } : {}) },
      })))
      return null
    } catch (e) {
      const msg = e instanceof Error ? e.message : ''
      return /reconnect|scope|permission/i.test(msg) ? msg.slice(0, 200) : null
    }
  })
  const firstNotice = notices.find((n): n is string => Boolean(n))
  if (firstNotice) notice = firstNotice
  return { notice, syncedAt: new Date().toISOString(), coverage: { posts: list.length, platforms: [...new Set(list.map((t) => t.platform))] } }
}

const READ_KIND = 'inbox-read'
type ReadState = { wm: string | null; ids: string[] }
async function readState(ws: string, me: string): Promise<ReadState> {
  const row = await prisma.oauthKv.findUnique({ where: { kind_key: { kind: READ_KIND, key: `${ws}:${me}` } } })
  try {
    const v = JSON.parse(row?.value || '{}') as Partial<ReadState>
    return { wm: typeof v.wm === 'string' ? v.wm : null, ids: Array.isArray(v.ids) ? v.ids.filter((x): x is string => typeof x === 'string') : [] }
  } catch {
    return { wm: null, ids: [] }
  }
}
async function saveRead(ws: string, me: string, st: ReadState) {
  const value = JSON.stringify({ wm: st.wm, ids: st.ids.slice(-500) })
  await prisma.oauthKv.upsert({ where: { kind_key: { kind: READ_KIND, key: `${ws}:${me}` } }, create: { kind: READ_KIND, key: `${ws}:${me}`, value }, update: { value } })
}
const UNREAD_WINDOW_MS = 7 * 24 * 3600 * 1000

async function assigneesOf(workspaceId: string) {
  const ws = await prisma.workspace.findUnique({ where: { id: workspaceId }, select: { ownerId: true } })
  const members = await prisma.workspaceMember.findMany({ where: { workspaceId, acceptedAt: { not: null }, userId: { not: null } }, select: { userId: true } })
  const ids = [...new Set([ws?.ownerId, ...members.map((m) => m.userId)].filter((x): x is string => !!x))]
  const profiles = ids.length ? await prisma.profile.findMany({ where: { userId: { in: ids } }, select: { userId: true, displayName: true } }) : []
  const users = ids.length ? await prisma.user.findMany({ where: { id: { in: ids } }, select: { id: true, email: true } }) : []
  return ids.map((id) => ({ userId: id, name: profiles.find((p) => p.userId === id)?.displayName || users.find((u) => u.id === id)?.email?.split('@')[0] || 'Member' }))
}

/** Run async work with a fixed number of parallel lanes (keeps provider calls from serializing). */
async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T, i: number) => Promise<R>): Promise<R[]> {
  const out = new Array<R>(items.length)
  let next = 0
  const lanes = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const i = next++
      out[i] = await fn(items[i], i)
    }
  })
  await Promise.all(lanes)
  return out
}

export async function getInbox(ctx: ApiCtx | null, workspaceId: string, opts?: { refresh?: boolean }): Promise<InboxState> {
  const me = requireUserCtx(ctx).user.id
  const { permissions } = await requireWorkspaceAccessCtx(ctx, workspaceId, 'any')
  const ws = String(workspaceId)
  let notice: string | null = null
  let syncedAt: string | null = null
  let syncing = false
  const last = lastSync.get(ws) ?? 0
  if (opts?.refresh || Date.now() - last > SYNC_GAP_MS * 6) {
    if (opts?.refresh && Date.now() - last < SYNC_GAP_MS) {
      syncedAt = new Date(last).toISOString()
    } else {
      // Once there is something to show, provider calls never block the page: the
      // sync runs in the background and the client asks again when it finishes.
      const existing = await prisma.inboxItem.count({ where: { workspaceId: ws } })
      lastSync.set(ws, Date.now())
      if (existing > 0) {
        syncing = true
        void syncComments(ws)
          .then((r) => {
            lastCoverage.set(ws, r.coverage)
            lastSync.set(ws, Date.now())
          })
          .catch((e) => console.error('[inbox] background sync failed', e instanceof Error ? e.message : e))
      } else {
        try {
          const r = await syncComments(ws)
          notice = r.notice
          syncedAt = r.syncedAt
          lastCoverage.set(ws, r.coverage)
        } catch (e) {
          console.error('[inbox] sync failed', e instanceof Error ? e.message : e)
        }
      }
    }
  }
  const rows = await prisma.inboxItem.findMany({ where: { workspaceId: ws }, orderBy: [{ postedAt: 'desc' }, { createdAt: 'desc' }], take: 300 })
  const rs = await readState(ws, me)
  const wm = rs.wm ? Date.parse(rs.wm) : 0
  const readIds = new Set(rs.ids)
  const items: InboxEntry[] = rows.map((r) => ({
    id: r.id,
    platform: r.platform,
    postTitle: r.postTitle,
    platformPostId: r.platformPostId,
    author: r.authorName,
    text: r.text,
    postedAt: r.postedAt ? r.postedAt.toISOString() : null,
    status: r.status === 'done' ? 'done' : r.status === 'progress' ? 'progress' : 'open',
    unread: r.status !== 'done' && !r.repliedAt && !readIds.has(r.id) && (r.postedAt ?? r.createdAt).getTime() > Math.max(wm, Date.now() - UNREAD_WINDOW_MS),
    canPrivateReply: r.platform === 'instagram' && !r.repliedAt && !!r.postedAt && Date.now() - r.postedAt.getTime() < 6.9 * 24 * 3600 * 1000,
    assignedTo: r.assignedTo,
    replyText: r.replyText,
    repliedAt: r.repliedAt ? r.repliedAt.toISOString() : null,
    hidden: r.hidden,
    liked: r.liked,
    pinned: r.pinned,
  }))
  return {
    items,
    assignees: await assigneesOf(ws),
    meId: me,
    canReply: permissions.includes('content_edit') || permissions.includes('publish') || permissions.includes('channels'),
    counts: { open: items.filter((i) => i.status === 'open').length, progress: items.filter((i) => i.status === 'progress').length, done: items.filter((i) => i.status === 'done').length, mine: items.filter((i) => i.assignedTo === me && i.status !== 'done').length, unread: items.filter((i) => i.unread).length },
    notice,
    syncing,
    syncedAt: syncedAt ?? (lastSync.get(ws) ? new Date(lastSync.get(ws)!).toISOString() : null),
    coverage: lastCoverage.get(ws) ?? null,
  }
}

async function writer(ctx: ApiCtx | null, workspaceId: string) {
  const userId = requireUserCtx(ctx).user.id
  const { permissions } = await requireWorkspaceAccessCtx(ctx, workspaceId, 'any')
  if (!(permissions.includes('content_edit') || permissions.includes('publish') || permissions.includes('channels'))) throw new Error('Forbidden')
  await assertWorkspaceWritable(ctx, workspaceId)
  return userId
}

async function itemOf(workspaceId: string, id: string) {
  const row = await prisma.inboxItem.findFirst({ where: { id: String(id), workspaceId: String(workspaceId) } })
  if (!row) throw new Error('Not found')
  return row
}

export async function assignInboxItem(ctx: ApiCtx | null, workspaceId: string, id: string, userId: string | null) {
  const me = await writer(ctx, workspaceId)
  const row = await itemOf(workspaceId, id)
  let target: string | null = null
  if (userId) {
    const ok = (await assigneesOf(String(workspaceId))).some((a) => a.userId === String(userId))
    if (!ok) throw new Error('That person is not in this workspace')
    target = String(userId)
  }
  await prisma.inboxItem.update({ where: { id: row.id }, data: { assignedTo: target } })
  if (target && target !== me) {
    const { createNotification } = await import('@/lib/notifications/create')
    const snippet = row.text.replace(/\s+/g, ' ').slice(0, 80)
    await createNotification({
      userId: target,
      type: 'TASK_ASSIGNED',
      title: 'A comment was assigned to you',
      body: `${row.authorName ? row.authorName + ': ' : ''}${snippet}`,
      link: `/workspace/${workspaceId}/inbox`,
      ar: { title: 'تعليق اتحوّل لك', body: `${row.authorName ? row.authorName + ': ' : ''}${snippet}` },
    })
  }
  return { ok: true }
}

export async function setInboxStatus(ctx: ApiCtx | null, workspaceId: string, id: string, status: 'open' | 'progress' | 'done') {
  await writer(ctx, workspaceId)
  const row = await itemOf(workspaceId, id)
  await prisma.inboxItem.update({ where: { id: row.id }, data: { status: status === 'done' ? 'done' : status === 'progress' ? 'progress' : 'open' } })
  return { ok: true }
}

export async function replyInboxItem(ctx: ApiCtx | null, workspaceId: string, id: string, text: string) {
  const me = await writer(ctx, workspaceId)
  const row = await itemOf(workspaceId, id)
  const message = String(text ?? '').trim().slice(0, MAX_REPLY)
  if (!message) throw new Error('Write a reply first')
  if (row.repliedAt) throw new Error('This comment already has a reply')
  const c = await cfgFor(String(workspaceId))
  if (!c) throw new Error('Replies are not switched on for this platform yet')
  await c.up.replyToComment(c.cfg, row.platform, row.externalId, message, row.platformPostId ?? undefined)
  await prisma.inboxItem.update({ where: { id: row.id }, data: { replyText: message, repliedAt: new Date(), repliedBy: me, status: 'done' } })
  return { ok: true }
}

export async function hideInboxItem(ctx: ApiCtx | null, workspaceId: string, id: string, hidden: boolean) {
  await writer(ctx, workspaceId)
  const row = await itemOf(workspaceId, id)
  if (!['instagram', 'facebook', 'youtube', 'tiktok'].includes(row.platform)) throw new Error('Hiding is not available on this channel')
  if (!row.platformPostId) throw new Error('This comment has no post to hide it on. Press Refresh and try again')
  const c = await cfgFor(String(workspaceId))
  if (!c) throw new Error('Not available right now')
  await c.up.commentAction(c.cfg, row.platform, row.externalId, hidden ? 'hide' : 'unhide', row.platformPostId ?? undefined)
  await prisma.inboxItem.update({ where: { id: row.id }, data: { hidden: !!hidden } })
  return { ok: true }
}

export const LIKE_PLATFORMS = ['instagram', 'facebook', 'youtube', 'tiktok', 'threads', 'bluesky', 'x']
export const PIN_PLATFORMS = ['instagram', 'facebook', 'youtube', 'tiktok', 'threads', 'bluesky']
export const DELETE_PLATFORMS = ['instagram', 'facebook', 'youtube', 'linkedin', 'tiktok']

export async function likeInboxItem(ctx: ApiCtx | null, workspaceId: string, id: string, on: boolean) {
  await writer(ctx, workspaceId)
  const row = await itemOf(workspaceId, id)
  if (!LIKE_PLATFORMS.includes(row.platform)) throw new Error('Likes are not available on this channel')
  const c = await cfgFor(String(workspaceId))
  if (!c) throw new Error('Not available right now')
  await c.up.commentAction(c.cfg, row.platform, row.externalId, on ? 'like' : 'unlike', row.platformPostId ?? undefined)
  await prisma.inboxItem.update({ where: { id: row.id }, data: { liked: !!on } })
  return { ok: true }
}

export async function pinInboxItem(ctx: ApiCtx | null, workspaceId: string, id: string, on: boolean) {
  await writer(ctx, workspaceId)
  const row = await itemOf(workspaceId, id)
  if (!PIN_PLATFORMS.includes(row.platform)) throw new Error('Pinning is not available on this channel')
  if (!row.platformPostId) throw new Error('This comment has no post to pin it on')
  const c = await cfgFor(String(workspaceId))
  if (!c) throw new Error('Not available right now')
  await c.up.commentAction(c.cfg, row.platform, row.externalId, on ? 'pin' : 'unpin', row.platformPostId)
  await prisma.inboxItem.update({ where: { id: row.id }, data: { pinned: !!on } })
  return { ok: true }
}

export async function deleteInboxItem(ctx: ApiCtx | null, workspaceId: string, id: string) {
  await writer(ctx, workspaceId)
  const row = await itemOf(workspaceId, id)
  if (!DELETE_PLATFORMS.includes(row.platform)) throw new Error('Deleting is not available on this channel')
  const c = await cfgFor(String(workspaceId))
  if (!c) throw new Error('Not available right now')
  await c.up.deleteComment(c.cfg, row.platform, row.externalId, row.platformPostId ?? undefined)
  await prisma.inboxItem.delete({ where: { id: row.id } })
  return { ok: true }
}

// ---- Automatic replies ----------------------------------------------------

async function autoCfg(workspaceId: string) {
  const c = await cfgFor(String(workspaceId))
  if (!c) throw new Error('Automatic replies are not switched on for this platform yet')
  return c
}
const AUTO_TRIGGERS = ['comment', 'story_reply', 'story_mention', 'dm_keyword']
const AUTO_MONITOR_PLATFORMS = ['instagram', 'tiktok', 'youtube', 'facebook', 'threads', 'bluesky']

function cleanKeywords(v: unknown): string[] {
  return (Array.isArray(v) ? v : []).map((k) => String(k).trim()).filter(Boolean).slice(0, 20)
}
function cleanButtons(v: unknown): Array<{ title: string; url: string }> {
  const out: Array<{ title: string; url: string }> = []
  for (const b of (Array.isArray(v) ? v : []).slice(0, 3)) {
    const title = String((b as { title?: unknown })?.title ?? '').trim().slice(0, 20)
    const url = String((b as { url?: unknown })?.url ?? '').trim()
    if (!title && !url) continue
    if (!title || !/^https:\/\/[^\s]+$/i.test(url)) throw new Error('Each button needs a title and a link that starts with https://')
    out.push({ title, url })
  }
  return out
}

export async function getAutomation(ctx: ApiCtx | null, workspaceId: string) {
  requireUserCtx(ctx)
  await requireWorkspaceAccessCtx(ctx, workspaceId, 'any')
  const ig = await prisma.socialAccount.count({ where: { workspaceId: String(workspaceId), status: 'active', network: 'instagram', externalId: { startsWith: 'ws_' } } })
  const nets = (await prisma.socialAccount.findMany({ where: { workspaceId: String(workspaceId), status: 'active', externalId: { startsWith: 'ws_' } }, select: { network: true } })).map((a) => a.network)
  const c = await cfgFor(String(workspaceId))
  if (!c) return { available: false, instagram: false, rules: [], rulesEnabled: false, monitors: [], monitorPlatforms: [] as string[], error: '' }
  let rules: Awaited<ReturnType<typeof c.up.listAutoRules>>['rules'] = []
  let rulesEnabled = true
  let monitors: Awaited<ReturnType<typeof c.up.listAutoMonitors>> = []
  let error = ''
  if (ig) {
    try { const r = await c.up.listAutoRules(c.cfg); rules = r.rules; rulesEnabled = r.enabled } catch (e) { error = e instanceof Error ? e.message.slice(0, 200) : 'failed' }
  }
  if (nets.length) {
    try { monitors = await c.up.listAutoMonitors(c.cfg) } catch (e) { error = error || (e instanceof Error ? e.message.slice(0, 200) : 'failed') }
  }
  return { available: true, instagram: ig > 0, rules, rulesEnabled, monitors, monitorPlatforms: AUTO_MONITOR_PLATFORMS.filter((p) => nets.includes(p)), error }
}

export async function createAutoRule(ctx: ApiCtx | null, workspaceId: string, input: { message: string; triggers: string[]; keywords: string[]; buttons: Array<{ title: string; url: string }>; cooldownHours?: number }) {
  await writer(ctx, workspaceId)
  const message = String(input?.message ?? '').trim()
  const buttons = cleanButtons(input?.buttons)
  if (!message) throw new Error('Write the message to send first')
  if (message.length > (buttons.length ? 640 : 1000)) throw new Error(buttons.length ? 'With buttons the message can be 640 characters at most' : 'The message can be 1000 characters at most')
  const triggers = (Array.isArray(input?.triggers) ? input.triggers : []).map(String).filter((t) => AUTO_TRIGGERS.includes(t))
  if (!triggers.length) throw new Error('Choose when it should reply')
  const keywords = cleanKeywords(input?.keywords)
  if (triggers.includes('dm_keyword') && !keywords.length) throw new Error('Add at least one keyword for message keywords')
  const cooldownHours = Math.min(720, Math.max(0, Math.floor(Number(input?.cooldownHours ?? 24)) || 0))
  const ig = await prisma.socialAccount.count({ where: { workspaceId: String(workspaceId), status: 'active', network: 'instagram', externalId: { startsWith: 'ws_' } } })
  if (!ig) throw new Error('Connect Instagram first')
  const c = await autoCfg(workspaceId)
  await c.up.createAutoRule(c.cfg, { message, triggers, keywords, buttons, cooldownHours })
  return { ok: true }
}

export async function setAutoRule(ctx: ApiCtx | null, workspaceId: string, ruleId: string, action: 'pause' | 'resume' | 'delete') {
  await writer(ctx, workspaceId)
  if (!['pause', 'resume', 'delete'].includes(action)) throw new Error('Unknown action')
  const c = await autoCfg(workspaceId)
  // Only touch rules that belong to this workspace's profile.
  const { rules } = await c.up.listAutoRules(c.cfg)
  if (!rules.some((r) => r.id === String(ruleId))) throw new Error('Rule not found')
  await c.up.setAutoRuleState(c.cfg, String(ruleId), action)
  return { ok: true }
}

export async function startAutoMonitor(ctx: ApiCtx | null, workspaceId: string, input: { platform: string; postUrl: string; message: string; keywords: string[]; buttons: Array<{ title: string; url: string }> }) {
  await writer(ctx, workspaceId)
  const platform = String(input?.platform ?? '')
  if (!AUTO_MONITOR_PLATFORMS.includes(platform)) throw new Error('This channel does not support automatic replies')
  const have = await prisma.socialAccount.count({ where: { workspaceId: String(workspaceId), status: 'active', network: platform, externalId: { startsWith: 'ws_' } } })
  if (!have) throw new Error('Connect this channel first')
  const message = String(input?.message ?? '').trim()
  if (!message) throw new Error('Write the reply first')
  if (message.length > 1000) throw new Error('The reply can be 1000 characters at most')
  const postUrl = String(input?.postUrl ?? '').trim()
  if (!/^https:\/\/[^\s]+$/i.test(postUrl)) throw new Error('Paste the full link of the post (starts with https://)')
  const c = await autoCfg(workspaceId)
  await c.up.startAutoMonitor(c.cfg, { platform, postUrl, message, keywords: cleanKeywords(input?.keywords), buttons: platform === 'instagram' ? cleanButtons(input?.buttons) : [] })
  return { ok: true }
}

export async function setAutoMonitor(ctx: ApiCtx | null, workspaceId: string, id: string, action: 'pause' | 'resume' | 'stop' | 'delete') {
  await writer(ctx, workspaceId)
  if (!['pause', 'resume', 'stop', 'delete'].includes(action)) throw new Error('Unknown action')
  const c = await autoCfg(workspaceId)
  const list = await c.up.listAutoMonitors(c.cfg)
  if (!list.some((m) => m.id === String(id))) throw new Error('Monitor not found')
  await c.up.setAutoMonitorState(c.cfg, String(id), action)
  return { ok: true }
}

export const inboxHandlers: Record<string, Handler> = {
  getInbox: getInbox as unknown as Handler,
  assignInboxItem: assignInboxItem as unknown as Handler,
  setInboxStatus: setInboxStatus as unknown as Handler,
  replyInboxItem: replyInboxItem as unknown as Handler,
  hideInboxItem: hideInboxItem as unknown as Handler,
  likeInboxItem: likeInboxItem as unknown as Handler,
  pinInboxItem: pinInboxItem as unknown as Handler,
  deleteInboxItem: deleteInboxItem as unknown as Handler,
  getAutomation: getAutomation as unknown as Handler,
  createAutoRule: createAutoRule as unknown as Handler,
  setAutoRule: setAutoRule as unknown as Handler,
  startAutoMonitor: startAutoMonitor as unknown as Handler,
  setAutoMonitor: setAutoMonitor as unknown as Handler,
}

// ---------------------------------------------------------------------------
// Direct messages: read live from the provider, nothing stored here.
// ---------------------------------------------------------------------------

const dmCache = new Map<string, { exp: number; value: unknown }>()

export interface DmInbox {
  channels: Array<{ platform: string; handle: string | null; conversations: import('@/lib/publishing/uploadpost').DmConversation[]; error: string | null }>
  canReply: boolean
  available: boolean
  fetchedAt?: string
}

export async function getDmInbox(ctx: ApiCtx | null, workspaceId: string, refresh?: boolean): Promise<DmInbox> {
  requireUserCtx(ctx)
  const { permissions } = await requireWorkspaceAccessCtx(ctx, workspaceId, 'any')
  const ws = String(workspaceId)
  const canReply = permissions.includes('content_edit') || permissions.includes('publish') || permissions.includes('channels')
  const c = await cfgFor(ws)
  if (!c) return { channels: [], canReply, available: false }
  const key = `dm:${ws}`
  const hit = dmCache.get(key)
  if (!refresh && hit && hit.exp > Date.now()) return { ...(hit.value as DmInbox), canReply }
  const accounts = await prisma.socialAccount.findMany({ where: { workspaceId: ws, status: 'active', network: { in: [...c.up.DM_PLATFORMS] } }, select: { network: true, handle: true } })
  const channels: DmInbox['channels'] = []
  for (const a of accounts) {
    try {
      const conversations = await c.up.listDmConversations(c.cfg, a.network, a.handle)
      channels.push({ platform: a.network, handle: a.handle, conversations, error: null })
    } catch (e) {
      channels.push({ platform: a.network, handle: a.handle, conversations: [], error: (e instanceof Error ? e.message : 'Could not load messages').slice(0, 200) })
    }
  }
  const value: DmInbox = { channels, canReply, available: true, fetchedAt: new Date().toISOString() }
  if (dmCache.size > 200) dmCache.delete(dmCache.keys().next().value as string)
  dmCache.set(key, { exp: Date.now() + 60_000, value })
  return value
}

export async function sendDmReply(ctx: ApiCtx | null, workspaceId: string, platform: string, conversationId: string, recipientId: string | null, text: string) {
  await writer(ctx, workspaceId)
  const ws = String(workspaceId)
  const c = await cfgFor(ws)
  if (!c) throw new Error('Messages are not switched on for this platform yet')
  if (!(c.up.DM_PLATFORMS as readonly string[]).includes(platform)) throw new Error('Messages are not available on this channel')
  const acc = await prisma.socialAccount.findFirst({ where: { workspaceId: ws, network: platform, status: 'active' }, select: { id: true } })
  if (!acc) throw new Error('This channel is not connected')
  const message = String(text ?? '').trim().slice(0, platform === 'bluesky' ? 1000 : 2000)
  if (!message) throw new Error('Write a message first')
  await c.up.sendDm(c.cfg, platform, { conversationId: String(conversationId), recipientId: recipientId ? String(recipientId) : null, text: message })
  dmCache.delete(`dm:${ws}`)
  return { ok: true }
}

inboxHandlers.getDmInbox = getDmInbox as unknown as Handler
inboxHandlers.sendDmReply = sendDmReply as unknown as Handler

/** Mark one or more comments (or all) as read for the signed-in member. Stored per member; nothing is sent anywhere. */
export async function markInboxRead(ctx: ApiCtx | null, workspaceId: string, ids: string[] | 'all') {
  const me = requireUserCtx(ctx).user.id
  await requireWorkspaceAccessCtx(ctx, workspaceId, 'any')
  const ws = String(workspaceId)
  const st = await readState(ws, me)
  if (ids === 'all') {
    st.wm = new Date().toISOString()
    st.ids = []
  } else {
    const have = new Set(st.ids)
    for (const id of (Array.isArray(ids) ? ids : []).slice(0, 200)) have.add(String(id))
    st.ids = [...have]
  }
  await saveRead(ws, me, st)
  return { ok: true }
}

/** Private reply (DM) to the author of an Instagram comment, only within Instagram's 7 day window. */
export async function privateReplyInboxItem(ctx: ApiCtx | null, workspaceId: string, id: string, text: string) {
  const me = await writer(ctx, workspaceId)
  const row = await itemOf(workspaceId, id)
  if (row.platform !== 'instagram') throw new Error('Private replies are only available on Instagram')
  if (!row.postedAt || Date.now() - row.postedAt.getTime() > 6.9 * 24 * 3600 * 1000) throw new Error('Instagram only allows a private reply within 7 days of the comment')
  const message = String(text ?? '').trim().slice(0, 1000)
  if (!message) throw new Error('Write a message first')
  const c = await cfgFor(String(workspaceId))
  if (!c) throw new Error('Replies are not switched on for this platform yet')
  await c.up.privateReplyToComment(c.cfg, row.externalId, message)
  await markInboxRead(ctx, workspaceId, [row.id])
  void me
  return { ok: true }
}
inboxHandlers.markInboxRead = markInboxRead as unknown as Handler
inboxHandlers.privateReplyInboxItem = privateReplyInboxItem as unknown as Handler
