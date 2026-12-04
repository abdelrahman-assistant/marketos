import { prisma } from '@/lib/prisma'
import { decryptToken } from '@/lib/crypto'
import { getPublisher, PublishError, type ProviderConfig } from '.'
import { blueskyPublisher } from './bluesky'
import { createNotification } from '@/lib/notifications/create'

/** Tell the people who can act (poster + workspace owner) that a post failed for good. */
export async function alertFailure(job: { id: string; workspaceId: string; createdBy: string | null; text: string; provider: string }, error: string, reconnect: boolean) {
  try {
    const ws = await prisma.workspace.findUnique({ where: { id: job.workspaceId }, select: { ownerId: true, name: true } })
    const recipients = new Set<string>([ws?.ownerId, job.createdBy].filter((x): x is string => !!x))
    const snippet = job.text.replace(/\s+/g, ' ').slice(0, 80)
    for (const userId of recipients) {
      await createNotification({
        userId,
        type: reconnect ? 'ACCOUNT_RECONNECT' : 'PUBLISH_FAILED',
        title: reconnect ? 'Reconnect your account' : 'A scheduled post failed to publish',
        body: reconnect ? `Publishing to ${job.provider} stopped: ${error}. "${snippet}" was not posted.` : `"${snippet}" could not be published after retries: ${error}`,
        link: `/workspace/${job.workspaceId}/connect`,
        ar: reconnect
          ? { title: 'أعد ربط حسابك', body: `النشر على ${job.provider} اتوقف: ${error}. البوست "${snippet}" ما اتنشرش.` }
          : { title: 'فشل نشر بوست مجدول', body: `تعذّر نشر "${snippet}" بعد عدة محاولات: ${error}` },
      })
    }
    const { sendPublishFailedEmail } = await import('@/lib/resend/send')
    const users = await prisma.user.findMany({ where: { id: { in: [...recipients] } }, select: { email: true } })
    for (const u of users) if (u.email) await sendPublishFailedEmail(u.email, { workspaceName: ws?.name ?? '', snippet, error, reconnect, url: `${process.env.NEXT_PUBLIC_APP_URL || 'https://marktos.online'}/workspace/${job.workspaceId}/connect` }).catch(() => {})
  } catch (e) {
    console.error('[publishing] alert failed', e)
  }
}

/** A connected channel needs the owner to sign in again. In-app, push and email, once per event. */
export async function alertReconnectNeeded(workspaceId: string, network: string, handle: string) {
  try {
    const ws = await prisma.workspace.findUnique({ where: { id: workspaceId }, select: { ownerId: true, name: true } })
    const members = await prisma.workspaceMember.findMany({ where: { workspaceId, acceptedAt: { not: null }, role: { in: ['admin', 'manager', 'owner'] } }, select: { userId: true } }).catch(() => [])
    const recipients = new Set<string>([ws?.ownerId, ...members.map((m) => m.userId)].filter((x): x is string => !!x))
    const label = `${network} ${handle ? '@' + handle : ''}`.trim()
    for (const userId of recipients) {
      await createNotification({
        userId,
        type: 'ACCOUNT_RECONNECT',
        title: 'Reconnect your account',
        body: `${ws?.name || 'Workspace'}: ${label} needs to be reconnected. Posts to it will fail until then.`,
        link: `/workspace/${workspaceId}/connect`,
        ar: { title: 'أعد ربط حسابك', body: `${ws?.name || 'مساحة العمل'}: ${label} محتاج إعادة ربط. البوستات عليه هتفشل لحد ما تربطه تاني.` },
      })
    }
    const { sendPublishFailedEmail } = await import('@/lib/resend/send')
    const users = await prisma.user.findMany({ where: { id: { in: [...recipients] } }, select: { email: true } })
    for (const u of users) if (u.email) await sendPublishFailedEmail(u.email, { workspaceName: ws?.name ?? '', snippet: label, error: 'The connection expired', reconnect: true, url: `${process.env.NEXT_PUBLIC_APP_URL || 'https://marktos.online'}/workspace/${workspaceId}/connect` }).catch(() => {})
  } catch (e) {
    console.error('[publishing] reconnect alert failed', e)
  }
}

const MAX_ATTEMPTS = 3
let running = false

export function loadConnectionConfig(conn: { settings: unknown; secretEnc: string | null }): ProviderConfig {
  const cfg: ProviderConfig = {}
  const settings = (conn.settings ?? {}) as Record<string, unknown>
  for (const [k, v] of Object.entries(settings)) if (typeof v === 'string') cfg[k] = v
  const raw = decryptToken(conn.secretEnc)
  if (raw) {
    try {
      for (const [k, v] of Object.entries(JSON.parse(raw) as Record<string, unknown>)) if (typeof v === 'string') cfg[k] = v
    } catch {
      /* corrupt secret blob: treated as missing */
    }
  }
  return cfg
}

async function runJob(id: string) {
  const job = await prisma.publishJob.findUnique({ where: { id } })
  if (!job) return
  const markContent = (data: { status: string; publishedAt?: Date; platform?: string }) => {
    if (data.status === 'published' && job.createdBy) {
      const snippet = job.text.replace(/\s+/g, ' ').slice(0, 80)
      createNotification({
        userId: job.createdBy,
        type: 'PUBLISH_SUCCEEDED',
        title: `Published to ${job.provider}`,
        body: `"${snippet}" is live.`,
        ar: { title: `تم النشر على ${job.provider}`, body: `البوست "${snippet}" اتنشر.` },
        link: `/workspace/${job.workspaceId}/content`,
      }).catch(() => {})
    }
    return markContentRow(data)
  }
  const markContentRow = (data: { status: string; publishedAt?: Date; platform?: string }) =>
    job.contentId
      ? prisma.content.updateMany({ where: { id: job.contentId, workspaceId: job.workspaceId }, data: { ...data, ...(data.platform ? { platforms: [data.platform] } : {}) } }).catch(() => {})
      : Promise.resolve()
  // Hourly Postiz limit reached: keep the job queued, free the attempt, try again when a slot opens.
  const deferForRateLimit = async (ms: number) => {
    await prisma.publishJob.update({
      where: { id },
      data: { status: 'queued', attempts: { decrement: 1 }, error: 'Waiting for the hourly publishing limit', scheduledFor: new Date(Date.now() + ms) },
    })
  }
  const fail = async (error: string) => {
    await prisma.publishJob.update({ where: { id }, data: { status: 'failed', error: error.slice(0, 500) } })
    await markContent({ status: 'failed' })
    await alertFailure(job, error, /reconnect/i.test(error))
  }
  try {
    // A suspended or archived workspace must never publish, even if a job was
    // already queued before the admin action.
    const wsState = await prisma.workspace.findUnique({ where: { id: job.workspaceId }, select: { suspendedByAdmin: true, archivedAt: true } })
    if (wsState?.suspendedByAdmin) return void (await fail('Workspace suspended by the platform. Publishing is frozen until the suspension is lifted.'))
    if (wsState?.archivedAt) return void (await fail('Workspace archived. Publishing is disabled until it is restored.'))
    if (job.accountId) {
      const acc = await prisma.socialAccount.findUnique({ where: { id: job.accountId } })
      if (!acc || acc.status !== 'active') return void (await fail('Account is disconnected'))
      const { channelPublishBlockReason } = await import('@/lib/billing/channels')
      const channelBlock = await channelPublishBlockReason(acc)
      if (channelBlock) return void (await fail(channelBlock))
      const secret = JSON.parse(decryptToken(acc.secretEnc) || '{}') as { appPassword?: string; oauth?: boolean; did?: string; mastodon?: boolean; instance?: string; token?: string; chatWebhook?: string; url?: string; linkedin?: boolean; postiz?: boolean; integrationId?: string; sub?: string; orgId?: string; x?: boolean; refreshToken?: string; expiresAt?: number; xUserId?: string; telegram?: boolean; chatId?: string; discordBot?: boolean; channelId?: string; uploadpost?: boolean; user?: string; platform?: string }
      // Upload-Post channels carry their own profile and platform on the account row,
      // so a workspace with several channels publishes each through its own profile.
      if (secret.uploadpost === true) {
        const { uploadPostPublisher } = await import('./uploadpost')
        const result = await uploadPostPublisher.publish(
          { user: String(secret.user || ''), platform: String(secret.platform || '') },
          { text: job.text, mediaUrls: job.mediaUrls, scheduledFor: job.scheduledFor, options: (job.options ?? undefined) as { firstComment?: string; story?: boolean; settings?: Record<string, string | boolean | number> } | undefined },
        )
        await prisma.publishJob.update({
          where: { id },
          data: { status: 'published', provider: job.provider, externalId: result.externalId, externalUrl: result.externalUrl ?? null, error: null, publishedAt: new Date() },
        })
        await markContent({ status: 'published', publishedAt: new Date(), platform: job.provider })
        return
      }
      if (acc.network === 'discord' && secret.discordBot && secret.channelId) {
        const images: { bytes: Buffer; mime: string; name: string }[] = []
        try {
          const fsp = await import('fs/promises')
          const pth = await import('path')
          const { UPLOAD_DIR } = await import('../upload')
          const MIME: Record<string, string> = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif' }
          for (const u of job.mediaUrls) {
            const name = pth.basename(String(u).split('?')[0])
            const mime = MIME[pth.extname(name).toLowerCase()]
            if (!mime) return void (await fail('Only images can be posted to Discord for now'))
            images.push({ bytes: await fsp.readFile(pth.join(UPLOAD_DIR, name)), mime, name })
          }
        } catch { return void (await fail('Attached media file was not found')) }
        try {
          const { publishToDiscordBot } = await import('./discord')
          const r = await publishToDiscordBot(secret.channelId, job.text.trim(), images)
          await prisma.publishJob.update({ where: { id }, data: { status: 'published', externalId: r.id || null, externalUrl: null, error: null, publishedAt: new Date() } })
          await markContent({ status: 'published', publishedAt: new Date(), platform: job.provider })
          return
        } catch (e) {
          if ((e as { reconnect?: boolean }).reconnect) {
            await prisma.socialAccount.update({ where: { id: acc.id }, data: { status: 'reconnect' } })
            return void (await fail('Discord channel is unreachable. Make sure the MarketOS bot is still on the server with post permission.'))
          }
          throw e
        }
      }
      if ((acc.network === 'discord' || acc.network === 'slack') && secret.chatWebhook === acc.network && secret.url) {
        const images: { bytes: Buffer; mime: string; name: string }[] = []
        if (acc.network === 'slack' && job.mediaUrls.length) return void (await fail('Slack posts text only for now. Remove the image or post to another account.'))
        try {
          const fsp = await import('fs/promises')
          const pth = await import('path')
          const { UPLOAD_DIR } = await import('../upload')
          const MIME: Record<string, string> = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif' }
          for (const u of job.mediaUrls) {
            const name = pth.basename(String(u).split('?')[0])
            const mime = MIME[pth.extname(name).toLowerCase()]
            if (!mime) return void (await fail('Only images can be posted to Discord for now'))
            images.push({ bytes: await fsp.readFile(pth.join(UPLOAD_DIR, name)), mime, name })
          }
        } catch { return void (await fail('Attached media file was not found')) }
        try {
          const cw = await import('./chatwebhooks')
          const r = acc.network === 'discord' ? await cw.publishToDiscord(secret.url, job.text.trim(), images) : await cw.publishToSlack(secret.url, job.text.trim())
          await prisma.publishJob.update({ where: { id }, data: { status: 'published', externalId: r.id || null, externalUrl: r.url || null, error: null, publishedAt: new Date() } })
          await markContent({ status: 'published', publishedAt: new Date(), platform: job.provider })
          return
        } catch (e) {
          if ((e as { reconnect?: boolean }).reconnect) {
            await prisma.socialAccount.update({ where: { id: acc.id }, data: { status: 'reconnect' } })
            return void (await fail('Reconnect your account'))
          }
          throw e
        }
      }
      if (acc.network === 'mastodon' && secret.mastodon && secret.instance && secret.token) {
        const images: { bytes: Buffer; mime: string; name: string }[] = []
        try {
          const fsp = await import('fs/promises')
          const pth = await import('path')
          const { UPLOAD_DIR } = await import('../upload')
          const MIME: Record<string, string> = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif' }
          for (const u of job.mediaUrls) {
            const name = pth.basename(String(u).split('?')[0])
            const mime = MIME[pth.extname(name).toLowerCase()]
            if (!mime) return void (await fail('Only images can be posted to Mastodon for now'))
            images.push({ bytes: await fsp.readFile(pth.join(UPLOAD_DIR, name)), mime, name })
          }
        } catch { return void (await fail('Attached media file was not found')) }
        try {
          const { publishToMastodon } = await import('./mastodon')
          const r = await publishToMastodon(secret.instance, secret.token, job.id, job.text.trim(), images)
          await prisma.publishJob.update({ where: { id }, data: { status: 'published', externalId: r.id, externalUrl: r.url || null, error: null, publishedAt: new Date() } })
          await markContent({ status: 'published', publishedAt: new Date(), platform: job.provider })
          return
        } catch (e) {
          if ((e as { reconnect?: boolean }).reconnect) {
            await prisma.socialAccount.update({ where: { id: acc.id }, data: { status: 'reconnect' } })
            return void (await fail('Reconnect your account'))
          }
          throw e
        }
      }
      if (acc.network === 'telegram' && secret.telegram && secret.chatId) {
        const images: { bytes: Buffer; mime: string; name: string }[] = []
        try {
          const fsp = await import('fs/promises')
          const pth = await import('path')
          const { UPLOAD_DIR } = await import('../upload')
          const MIME: Record<string, string> = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif' }
          for (const u of job.mediaUrls) {
            const name = pth.basename(String(u).split('?')[0])
            const mime = MIME[pth.extname(name).toLowerCase()]
            if (!mime) return void (await fail('Only images can be posted to Telegram for now'))
            images.push({ bytes: await fsp.readFile(pth.join(UPLOAD_DIR, name)), mime, name })
          }
        } catch { return void (await fail('Attached media file was not found')) }
        try {
          const { publishToTelegram } = await import('./telegram')
          const r = await publishToTelegram(secret.chatId, job.text.trim(), images)
          await prisma.publishJob.update({ where: { id }, data: { status: 'published', externalId: r.id || null, externalUrl: null, error: null, publishedAt: new Date() } })
          await markContent({ status: 'published', publishedAt: new Date(), platform: job.provider })
          return
        } catch (e) {
          if ((e as { reconnect?: boolean }).reconnect) {
            await prisma.socialAccount.update({ where: { id: acc.id }, data: { status: 'reconnect' } })
            return void (await fail('Telegram channel is unreachable. Make sure the MarketOS bot is still an admin there.'))
          }
          throw e
        }
      }
      if (acc.network === 'linkedin_page') {
        // Postiz-backed LinkedIn Page. MarketOS schedules; Postiz publishes immediately.
        if (!secret.postiz || !secret.integrationId) {
          await prisma.socialAccount.update({ where: { id: acc.id }, data: { status: 'reconnect' } })
          return void (await fail('Reconnect your LinkedIn Page'))
        }
        const { postizCreds, postizPublisher, postizTakeSlot } = await import('./postiz')
        const creds = await postizCreds()
        if (!creds) return void (await fail('Publishing to LinkedIn Pages is temporarily unavailable'))
        const slot = await postizTakeSlot()
        if (!slot.ok) return void (await deferForRateLimit(slot.retryAfterMs))
        const r = await postizPublisher.publish({ ...creds, integrationId: secret.integrationId, channelType: 'linkedin-page' }, { text: job.text.trim(), mediaUrls: job.mediaUrls })
        await prisma.publishJob.update({ where: { id }, data: { status: 'published', externalId: r.externalId || null, externalUrl: r.externalUrl || null, error: null, publishedAt: new Date() } })
        await markContent({ status: 'published', publishedAt: new Date(), platform: job.provider })
        return
      }
      if (acc.network === 'linkedin' && secret.linkedin && secret.token && secret.sub) {
        const images: { bytes: Buffer; mime: string; name: string }[] = []
        try {
          const fsp = await import('fs/promises')
          const pth = await import('path')
          const { UPLOAD_DIR } = await import('../upload')
          const MIME: Record<string, string> = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif' }
          for (const u of job.mediaUrls) {
            const name = pth.basename(String(u).split('?')[0])
            const mime = MIME[pth.extname(name).toLowerCase()]
            if (!mime) return void (await fail('Only images can be posted to LinkedIn for now'))
            images.push({ bytes: await fsp.readFile(pth.join(UPLOAD_DIR, name)), mime, name })
          }
        } catch { return void (await fail('Attached media file was not found')) }
        try {
          const { publishToLinkedIn } = await import('./linkedin')
          const r = await publishToLinkedIn({ token: secret.token, sub: secret.sub, orgId: secret.orgId }, job.id, job.text.trim(), images)
          await prisma.publishJob.update({ where: { id }, data: { status: 'published', externalId: r.id || null, externalUrl: null, error: null, publishedAt: new Date() } })
          await markContent({ status: 'published', publishedAt: new Date(), platform: job.provider })
          return
        } catch (e) {
          if ((e as { reconnect?: boolean }).reconnect) {
            await prisma.socialAccount.update({ where: { id: acc.id }, data: { status: 'reconnect' } })
            return void (await fail('Reconnect your account'))
          }
          throw e
        }
      }
      if (acc.network === 'x' && secret.x && secret.token && secret.xUserId) {
        const images: { bytes: Buffer; mime: string; name: string }[] = []
        try {
          const fsp = await import('fs/promises')
          const pth = await import('path')
          const { UPLOAD_DIR } = await import('../upload')
          const MIME: Record<string, string> = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif' }
          for (const u of job.mediaUrls) {
            const name = pth.basename(String(u).split('?')[0])
            const mime = MIME[pth.extname(name).toLowerCase()]
            if (!mime) return void (await fail('Only images can be posted to X for now'))
            images.push({ bytes: await fsp.readFile(pth.join(UPLOAD_DIR, name)), mime, name })
          }
        } catch { return void (await fail('Attached media file was not found')) }
        try {
          const { xRefreshIfNeeded, publishToX } = await import('./x')
          const refreshed = await xRefreshIfNeeded(secret)
          if (refreshed.changed) {
            const { encryptToken } = await import('../crypto')
            await prisma.socialAccount.update({ where: { id: acc.id }, data: { secretEnc: encryptToken(JSON.stringify(refreshed.secret)) } })
          }
          const r = await publishToX(refreshed.secret, job.text.trim(), images)
          await prisma.publishJob.update({ where: { id }, data: { status: 'published', externalId: r.id || null, externalUrl: null, error: null, publishedAt: new Date() } })
          await markContent({ status: 'published', publishedAt: new Date(), platform: job.provider })
          return
        } catch (e) {
          if ((e as { reconnect?: boolean }).reconnect) {
            await prisma.socialAccount.update({ where: { id: acc.id }, data: { status: 'reconnect' } })
            return void (await fail('Reconnect your account'))
          }
          throw e
        }
      }
      if (secret.oauth && secret.did) {
        const { publishWithOAuth } = await import('../atproto-oauth')
        const { linkFacets } = await import('./bluesky')
        const text = job.text.trim()
        const facets = linkFacets(text)
        let uri: string
        const images: { bytes: Buffer; mime: string }[] = []
        try {
          const fsp = await import('fs/promises')
          const pth = await import('path')
          const { UPLOAD_DIR } = await import('../upload')
          const MIME: Record<string, string> = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif' }
          for (const u of job.mediaUrls) {
            const name = pth.basename(String(u).split('?')[0])
            const mime = MIME[pth.extname(name).toLowerCase()]
            if (!mime) return void (await fail('Only images can be posted to Bluesky for now'))
            images.push({ bytes: await fsp.readFile(pth.join(UPLOAD_DIR, name)), mime })
          }
        } catch { return void (await fail('Attached media file was not found')) }
        try {
          uri = (await publishWithOAuth(secret.did, text, { $type: 'app.bsky.feed.post', createdAt: new Date().toISOString(), ...(facets.length ? { facets } : {}) }, images)).uri
        } catch (e) {
          const err = e as { retryable?: boolean; status?: number; message?: string }
          if (err.status === 401 || err.status === 403 || /session|token|expired|revoked/i.test(err.message || '')) {
            await prisma.socialAccount.update({ where: { id: acc.id }, data: { status: 'reconnect' } })
            return void (await fail('Reconnect your account'))
          }
          throw new PublishError(err.message || 'Publish failed', !!err.retryable)
        }
        const rkey = uri.split('/').pop() || ''
        await prisma.publishJob.update({ where: { id }, data: { status: 'published', externalId: uri, externalUrl: `https://bsky.app/profile/${acc.handle}/post/${rkey}`, error: null, publishedAt: new Date() } })
        await markContent({ status: 'published', publishedAt: new Date(), platform: job.provider })
        return
      }
      const r = await blueskyPublisher.publish({ handle: acc.handle, appPassword: secret.appPassword || '' }, { text: job.text, mediaUrls: job.mediaUrls })
      await prisma.publishJob.update({ where: { id }, data: { status: 'published', externalId: r.externalId, externalUrl: r.externalUrl ?? null, error: null, publishedAt: new Date() } })
      await markContent({ status: 'published', publishedAt: new Date(), platform: job.provider })
      return
    }
    // Upload-Post channels carry their own profile and platform on the account row,
    // so a workspace with several channels publishes each through its own profile.
    const conn = await prisma.publishingConnection.findFirst({ where: { workspaceId: job.workspaceId, isActive: true } })
    if (!conn) return void (await fail('No active publishing provider is configured'))
    const publisher = getPublisher(conn.provider)
    if (!publisher || !publisher.spec.implemented) return void (await fail(`${conn.provider} is not enabled yet`))
    if (conn.provider === 'postiz') {
      const { postizTakeSlot } = await import('./postiz')
      const slot = await postizTakeSlot()
      if (!slot.ok) return void (await deferForRateLimit(slot.retryAfterMs))
    }
    const result = await publisher.publish(loadConnectionConfig(conn), {
      text: job.text,
      mediaUrls: job.mediaUrls,
      scheduledFor: job.scheduledFor,
    })
    await prisma.publishJob.update({
      where: { id },
      data: { status: 'published', provider: conn.provider, externalId: result.externalId, externalUrl: result.externalUrl ?? null, error: null, publishedAt: new Date() },
    })
    if (job.contentId) {
      await prisma.content.updateMany({ where: { id: job.contentId, workspaceId: job.workspaceId }, data: { publishedAt: new Date(), status: 'published' } })
    }
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Publish failed'
    const retryable = e instanceof PublishError && e.retryable
    if (retryable && job.attempts < MAX_ATTEMPTS) {
      await prisma.publishJob.update({
        where: { id },
        data: { status: 'queued', error: msg.slice(0, 500), scheduledFor: new Date(Date.now() + job.attempts * 2 * 60_000) },
      })
    } else {
      await fail(msg)
    }
  }
}

export async function tick() {
  if (running) return
  running = true
  try {
    // Jobs stuck in "publishing" (API restarted mid-run) go back to the queue or fail.
    await prisma.$executeRaw`UPDATE publish_jobs SET status = CASE WHEN attempts >= ${MAX_ATTEMPTS} THEN 'failed' ELSE 'queued' END, error = 'Interrupted, retrying', updated_at = now() WHERE status = 'publishing' AND updated_at < now() - interval '5 minutes'`
    const claimed = await prisma.$queryRaw<{ id: string }[]>`
      UPDATE publish_jobs SET status = 'publishing', attempts = attempts + 1, updated_at = now()
      WHERE id IN (
        SELECT id FROM publish_jobs WHERE status = 'queued' AND scheduled_for <= now()
        ORDER BY scheduled_for LIMIT 5 FOR UPDATE SKIP LOCKED
      ) RETURNING id`
    for (const row of claimed) await runJob(row.id)
  } catch (e) {
    console.error('[publishing] worker tick failed', e)
  } finally {
    running = false
  }
}

/** Daily renewal reminders: pass ending within 5 days, or in the grace window. Nothing is deleted or disabled here. */
export async function sweepChannelExpiry() {
  try {
    const { isPerChannelBillingEnabled, CHANNEL_GRACE_DAYS } = await import('@/lib/billing/channels')
    if (!(await isPerChannelBillingEnabled())) return
    const DAY = 24 * 60 * 60 * 1000
    const now = Date.now()
    const accounts = await prisma.socialAccount.findMany({
      where: { status: 'active', paidUntil: { gt: new Date(now - CHANNEL_GRACE_DAYS * DAY), lt: new Date(now + 5 * DAY) } },
      select: { workspaceId: true, network: true, handle: true, paidUntil: true },
    })
    for (const a of accounts) {
      if (!a.paidUntil) continue
      const ws = await prisma.workspace.findUnique({ where: { id: a.workspaceId }, select: { ownerId: true } })
      if (!ws?.ownerId) continue
      const expired = a.paidUntil.getTime() <= now
      const daysLeft = Math.ceil((a.paidUntil.getTime() - now) / DAY)
      const graceLeft = Math.max(1, Math.ceil((a.paidUntil.getTime() + CHANNEL_GRACE_DAYS * DAY - now) / DAY))
      const title = expired ? `${a.network} channel pass ended` : `${a.network} channel pass ends soon`
      const body = expired
        ? `${a.handle}: your pass ended. It keeps publishing for ${graceLeft} more day(s), then pauses. Your content and connection are kept. Renew to continue.`
        : `${a.handle}: your pass ends in ${daysLeft} day(s). Renew to keep publishing.`
      const stage = expired ? 'grace' : daysLeft <= 1 ? 'one' : 'five'
      const link = `/workspace/${a.workspaceId}/connect?exp=${stage}`
      // Email once per stage and channel (before today's in-app row is created).
      const emailed = await prisma.notification.findFirst({ where: { userId: ws.ownerId, type: 'CHANNEL_EXPIRY', link, body: { startsWith: `${a.handle}:` }, createdAt: { gt: new Date(now - 6 * DAY) } }, select: { id: true } })
      if (!emailed) {
        try {
          const owner = await prisma.user.findUnique({ where: { id: ws.ownerId }, select: { email: true } })
          const wsRow = await prisma.workspace.findUnique({ where: { id: a.workspaceId }, select: { name: true } })
          if (owner?.email) {
            const { sendChannelExpiryEmail } = await import('@/lib/resend/send')
            await sendChannelExpiryEmail(owner.email, { workspaceName: wsRow?.name ?? '', channel: a.network, stage, graceDays: graceLeft, url: `${process.env.NEXT_PUBLIC_APP_URL || 'https://marktos.online'}${link}` })
          }
        } catch (e) { console.error('[publishing] expiry email failed', e) }
      }
      const dup = await prisma.notification.findFirst({ where: { userId: ws.ownerId, type: 'CHANNEL_EXPIRY', body, createdAt: { gt: new Date(now - 20 * 60 * 60 * 1000) } }, select: { id: true } })
      if (dup) continue
      await createNotification({
        userId: ws.ownerId, type: 'CHANNEL_EXPIRY', title, body, link,
        ar: expired
          ? { title: `اشتراك قناة ${a.network} انتهى`, body: `${a.handle}: الاشتراك انتهى. هيفضل بينشر ${graceLeft} يوم كمان وبعدها هيتوقف. محتواك واتصالك محفوظين. جدّد عشان تكمل.` }
          : { title: `اشتراك قناة ${a.network} هينتهي قريب`, body: `${a.handle}: الاشتراك هينتهي بعد ${daysLeft} يوم. جدّد عشان النشر يفضل شغال.` },
      })
    }
    // Past grace: free the paid Postiz slot of lapsed LinkedIn Page channels. The account and
    // its history stay (status "reconnect"); the customer reconnects after renewing.
    const lapsed = await prisma.socialAccount.findMany({ where: { network: 'linkedin_page', status: 'active', paidUntil: { lt: new Date(now - CHANNEL_GRACE_DAYS * DAY) } }, select: { id: true } })
    if (lapsed.length) {
      const { releasePostizSlotIfAny } = await import('@/lib/billing/channels')
      for (const l of lapsed) await releasePostizSlotIfAny(l.id)
    }
  } catch (e) {
    console.error('[publishing] expiry sweep failed', e)
  }
}

/** Once a day: record each connected workspace's follower counts so growth charts have history. */
export async function snapshotFollowers() {
  try {
    const rows = await prisma.socialAccount.findMany({ where: { status: 'active' }, distinct: ['workspaceId'], select: { workspaceId: true }, take: 300 })
    const { loadWorkspaceAnalytics } = await import('@/api/handlers/analytics')
    for (const r of rows) await loadWorkspaceAnalytics(r.workspaceId, true).catch(() => null)
  } catch (e) {
    console.error('[publishing] follower snapshot failed', e)
  }
}

export function startPublishWorker() {
  setTimeout(() => void snapshotFollowers(), 5 * 60_000).unref?.()
  setInterval(() => void snapshotFollowers(), 24 * 60 * 60 * 1000).unref?.()
  setTimeout(() => void sweepChannelExpiry(), 60_000).unref?.()
  setInterval(() => void sweepChannelExpiry(), 6 * 60 * 60 * 1000).unref?.()
  const timer = setInterval(() => void tick(), 30_000)
  timer.unref?.()
  console.log('[publishing] worker started (30s tick)')
}
