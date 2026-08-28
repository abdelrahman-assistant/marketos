import { prisma } from '@/lib/prisma'
import { encryptToken, decryptToken } from '@/lib/crypto'
import { publishToFacebook, publishToInstagram, getFacebookPostUrl, validateContentLength, refreshToken } from '@/lib/meta/client'
import { publishTweet } from '@/lib/x/client'
import { refreshAccessToken } from '@/lib/x/oauth'
import { assertAccountUsableForContent } from '@/lib/publishing/validation'
import { sendFcmNotification } from '@/lib/fcm'
import type { ConnectedAccount, Content, PublishLog } from '@/types'

const MAX_RETRIES = 3
const LOCK_TTL_SECONDS = 600
const BACKOFF_BASE_MS = 10 * 60 * 1000
const BACKOFF_MAX_MS = 24 * 60 * 60 * 1000
const MAX_CONCURRENT_ACCOUNT_GROUPS = Number(process.env.QUEUE_MAX_CONCURRENT_GROUPS) || 3
const VIDEO_EXT_REGEX = /\.(mp4|webm|mov|m4v|avi|mkv)(\?|$)/i

interface QueueItemResult {
  contentId: string
  status: 'published' | 'failed' | 'skipped'
  error?: string
}

function backoffDelay(attempts: number): number {
  return Math.min(BACKOFF_BASE_MS * 2 ** Math.max(attempts - 1, 0), BACKOFF_MAX_MS)
}

function getConnectedAccount(accounts: ConnectedAccount[], platform?: string) {
  if (platform) {
    return accounts.find((a) => a.platform === platform && a.status === 'connected')
  }
  return (
    accounts.find((a) => a.platform === 'facebook' && a.status === 'connected') ||
    accounts.find((a) => a.platform === 'instagram' && a.status === 'connected')
  )
}

function platformLabel(platform: string): string {
  switch (platform) {
    case 'x': return 'X'
    case 'tiktok': return 'TikTok'
    case 'instagram': return 'Instagram'
    default: return 'Facebook'
  }
}

function isTokenExpired(account: ConnectedAccount): boolean {
  if (!account.token_expires_at) return false
  const expiry = new Date(account.token_expires_at)
  return expiry.getTime() < Date.now()
}

function mapAccount(row: {
  id: string
  workspaceId: string
  platform: string
  accountName: string
  accountId: string
  accessToken: string
  refreshToken: string | null
  tokenExpiresAt: Date | null
  status: string
  createdAt: Date
  updatedAt: Date
}): ConnectedAccount {
  return {
    id: row.id,
    workspace_id: row.workspaceId,
    platform: row.platform as ConnectedAccount['platform'],
    account_name: row.accountName,
    account_id: row.accountId,
    access_token: decryptToken(row.accessToken) || '',
    refresh_token: decryptToken(row.refreshToken),
    token_expires_at: row.tokenExpiresAt ? row.tokenExpiresAt.toISOString() : null,
    status: row.status as ConnectedAccount['status'],
    created_at: row.createdAt.toISOString(),
    updated_at: row.updatedAt.toISOString(),
  }
}

function mapContent(row: {
  id: string
  workspaceId: string
  title: string
  caption: string
  platform: string
  platforms: unknown
  status: string
  campaignId: string | null
  mediaUrls: string[]
  scheduledAt: Date | null
  plannedAt: Date | null
  publishedAt: Date | null
  assignedTo: string | null
  reviewerId: string | null
  reviewNotes: string | null
  submittedForReviewAt: Date | null
  approvedBy: string | null
  approvedAt: Date | null
  createdAt: Date
  updatedAt: Date
  deletedAt: Date | null
}): Content {
  return {
    id: row.id,
    workspace_id: row.workspaceId,
    title: row.title,
    caption: row.caption,
    platform: row.platform as Content['platform'],
    platforms: row.platforms as Content['platforms'],
    status: row.status as Content['status'],
    campaign_id: row.campaignId,
    media_urls: row.mediaUrls,
    scheduled_at: row.scheduledAt ? row.scheduledAt.toISOString() : null,
    planned_at: row.plannedAt ? row.plannedAt.toISOString() : null,
    published_at: row.publishedAt ? row.publishedAt.toISOString() : null,
    assigned_to: row.assignedTo,
    reviewer_id: row.reviewerId,
    review_notes: row.reviewNotes,
    submitted_for_review_at: row.submittedForReviewAt ? row.submittedForReviewAt.toISOString() : null,
    approved_by: row.approvedBy,
    approved_at: row.approvedAt ? row.approvedAt.toISOString() : null,
    created_at: row.createdAt.toISOString(),
    updated_at: row.updatedAt.toISOString(),
    deleted_at: row.deletedAt ? row.deletedAt.toISOString() : null,
  }
}

// Local in-memory queue lock — replaces the previous edge-platform KV binding used
// before the Docker migration. Correct for a single-process standalone deployment.
// TODO: if you run multiple app replicas, switch to a DB/Redis-backed lock.
const queueLocks = new Map<string, number>()

async function acquireQueueLock(workspaceId: string): Promise<boolean> {
  const existing = queueLocks.get(workspaceId)
  if (existing && Date.now() - existing < LOCK_TTL_SECONDS * 1000) return false
  queueLocks.set(workspaceId, Date.now())
  return true
}

async function releaseQueueLock(workspaceId: string): Promise<void> {
  queueLocks.delete(workspaceId)
}

async function runWithConcurrency<T>(items: T[], limit: number, fn: (item: T) => Promise<void>): Promise<void> {
  let index = 0
  const workerCount = Math.max(1, Math.min(limit, items.length))

  await Promise.all(
    Array.from({ length: workerCount }, async () => {
      while (index < items.length) {
        const item = items[index++]
        await fn(item)
      }
    }),
  )
}

async function notify(
  ownerId: string | undefined,
  params: { type: 'success' | 'error'; title: string; body?: string; link?: string },
) {
  if (!ownerId) return
  await sendFcmNotification({
    userId: ownerId,
    title: params.title,
    body: params.body,
    data: params.link ? { link: params.link } : undefined,
  })
}

export async function processPublishingQueue(workspaceId: string) {
  const acquired = await acquireQueueLock(workspaceId)
  if (!acquired) {
    return { processed: 0, errors: ['Queue is locked by another run'], locked: true }
  }

  try {
    const workspace = await prisma.workspace.findUnique({
      where: { id: workspaceId },
      select: { ownerId: true },
    })
    const ownerId = workspace?.ownerId

    const now = new Date()
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)

    const [accountsRaw, items] = await Promise.all([
      prisma.connectedAccount.findMany({ where: { workspaceId } }),
      prisma.content.findMany({
        where: {
          workspaceId,
          status: 'scheduled',
          deletedAt: null,
          scheduledAt: { lte: now, gte: sevenDaysAgo },
        },
      }),
    ])

    const accounts: ConnectedAccount[] = accountsRaw.map(mapAccount)

    const results: QueueItemResult[] = []

    if (items.length === 0) {
      return { processed: 0, errors: [] }
    }

    const itemIds = items.map((item) => item.id)
    const failedLogs = await prisma.publishLog.findMany({
      where: { status: 'failed', contentId: { in: itemIds } },
      orderBy: { attemptedAt: 'desc' },
      select: { contentId: true, attemptedAt: true },
    })

    const failedCounts = new Map<string, number>()
    const lastFailedAt = new Map<string, number>()
    for (const log of failedLogs) {
      const contentId = log.contentId ?? ''
      failedCounts.set(contentId, (failedCounts.get(contentId) || 0) + 1)
      const time = log.attemptedAt ? new Date(log.attemptedAt).getTime() : 0
      if (time > (lastFailedAt.get(contentId) || 0)) lastFailedAt.set(contentId, time)
    }

    const groups = new Map<string, typeof items>()

    for (const rawItem of items) {
      const failedCount = failedCounts.get(rawItem.id) || 0
      if (failedCount >= MAX_RETRIES) {
        results.push({
          contentId: rawItem.id,
          status: 'failed',
          error: `Skipped after ${MAX_RETRIES} failed attempts.`,
        })
        continue
      }

      const lastFailed = lastFailedAt.get(rawItem.id)
      if (lastFailed) {
        const delayMs = backoffDelay(failedCount)
        const waitRemaining = lastFailed + delayMs - Date.now()
        if (waitRemaining > 0) {
          results.push({
            contentId: rawItem.id,
            status: 'skipped',
            error: `Retry paused (exponential backoff). Next attempt in ${Math.ceil(waitRemaining / 60000)}m.`,
          })
          continue
        }
      }

      const connectedAccount = getConnectedAccount(accounts, rawItem.platform)

      if (!connectedAccount) {
        results.push({ contentId: rawItem.id, status: 'failed', error: 'No connected account for this platform' })
        await notify(ownerId, {
          type: 'error',
          title: `Failed to publish ${rawItem.platform}`,
          body: 'No connected account for this platform.',
        })
        continue
      }

      try {
        assertAccountUsableForContent(connectedAccount, mapContent(rawItem))
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Account validation failed'
        results.push({ contentId: rawItem.id, status: 'failed', error: message })
        await notify(ownerId, { type: 'error', title: 'Publishing failed', body: message })
        continue
      }

      const group = groups.get(connectedAccount.id) || []
      group.push(rawItem)
      groups.set(connectedAccount.id, group)
    }

    const publishItem = async (connectedAccount: ConnectedAccount, item: typeof items[number]) => {
      const label = platformLabel(connectedAccount.platform)
      const platform = connectedAccount.platform
      const canRefresh = (platform === 'x' || platform === 'tiktok') && !!connectedAccount.refresh_token
      if (isTokenExpired(connectedAccount) && !canRefresh) {
        const message = `Your ${label} connection expired. Reconnect to publish.`
        results.push({ contentId: item.id, status: 'failed', error: message })
        await notify(ownerId, { type: 'error', title: 'Publishing failed', body: message })
        return
      }

      const caption = item.caption

      try {
        const lengthError = validateContentLength(platform, caption || '', item.title)
        if (lengthError) throw new Error(lengthError)

        const mediaUrls = item.mediaUrls
        if (platform === 'instagram' && (!mediaUrls || mediaUrls.length === 0)) {
          throw new Error('Instagram requires media (image or video) to publish')
        }

        await prisma.publishLog.create({
          data: {
            contentId: item.id,
            connectedAccountId: connectedAccount.id,
            status: 'publishing',
            attemptedAt: new Date(),
          },
        })

        let accessToken = connectedAccount.access_token

        if (platform === 'x') {
          if (isTokenExpired(connectedAccount) && connectedAccount.refresh_token) {
            const refreshed = await refreshAccessToken(connectedAccount.refresh_token)
            accessToken = refreshed.access_token

            await prisma.connectedAccount.update({
              where: { id: connectedAccount.id },
              data: {
                accessToken: encryptToken(refreshed.access_token),
                refreshToken: refreshed.refresh_token ? encryptToken(refreshed.refresh_token) : connectedAccount.refresh_token ? encryptToken(connectedAccount.refresh_token) : null,
                tokenExpiresAt: refreshed.expires_in
                  ? new Date(Date.now() + refreshed.expires_in * 1000)
                  : connectedAccount.token_expires_at
                    ? new Date(connectedAccount.token_expires_at)
                    : null,
              },
            })
          }

          const result = await publishTweet(accessToken, caption || '')

          if (!result.success) {
            if (result.errorType === 'token_expired' && connectedAccount.refresh_token) {
              const refreshed = await refreshAccessToken(connectedAccount.refresh_token)
              accessToken = refreshed.access_token

              await prisma.connectedAccount.update({
                where: { id: connectedAccount.id },
                data: {
                  accessToken: encryptToken(refreshed.access_token),
                  refreshToken: refreshed.refresh_token ? encryptToken(refreshed.refresh_token) : connectedAccount.refresh_token ? encryptToken(connectedAccount.refresh_token) : null,
                  tokenExpiresAt: refreshed.expires_in
                    ? new Date(Date.now() + refreshed.expires_in * 1000)
                    : connectedAccount.token_expires_at
                      ? new Date(connectedAccount.token_expires_at)
                      : null,
                },
              })

              const retryResult = await publishTweet(accessToken, caption || '')
              if (!retryResult.success) throw new Error(retryResult.error || 'Publish failed after token refresh')
              result.success = retryResult.success
              result.tweetId = retryResult.tweetId
              result.tweetUrl = retryResult.tweetUrl
            } else {
              throw new Error(result.error || 'Publish failed')
            }
          }

          const postUrl = result.tweetUrl || (result.tweetId ? `https://x.com/i/web/status/${result.tweetId}` : '')

          await prisma.publishLog.create({
            data: {
              contentId: item.id,
              connectedAccountId: connectedAccount.id,
              status: 'published',
              platformPostId: result.tweetId,
              platformPostUrl: postUrl,
              attemptedAt: new Date(),
            },
          })

          await prisma.content.update({
            where: { id: item.id },
            data: { status: 'published', publishedAt: new Date(), updatedAt: new Date() },
          })

          results.push({ contentId: item.id, status: 'published' })

          await notify(ownerId, {
            type: 'success',
            title: `Post published to ${label}`,
            body: (caption || '').slice(0, 120),
            link: postUrl,
          })
          return
        }

        if (platform === 'tiktok') {
          if (isTokenExpired(connectedAccount) && connectedAccount.refresh_token) {
            const { refreshAccessToken: refreshTikTokToken } = await import('@/lib/tiktok/oauth')
            const refreshed = await refreshTikTokToken(connectedAccount.refresh_token)
            accessToken = refreshed.access_token

            await prisma.connectedAccount.update({
              where: { id: connectedAccount.id },
              data: {
                accessToken: encryptToken(refreshed.access_token),
                refreshToken: refreshed.refresh_token ? encryptToken(refreshed.refresh_token) : connectedAccount.refresh_token ? encryptToken(connectedAccount.refresh_token) : null,
                tokenExpiresAt: refreshed.expires_in
                  ? new Date(Date.now() + refreshed.expires_in * 1000)
                  : connectedAccount.token_expires_at
                    ? new Date(connectedAccount.token_expires_at)
                    : null,
              },
            })
          }

          const videoUrl = (mediaUrls || []).find((url) => VIDEO_EXT_REGEX.test(url)) || null
          if (!videoUrl) throw new Error('TikTok requires a video to publish')

          const { publishVideoToTikTok, getTikTokPostUrl } = await import('@/lib/tiktok/client')
          const result = await publishVideoToTikTok(accessToken, videoUrl, caption || '')

          if (!result.success) {
            if (result.errorType === 'token_expired' && connectedAccount.refresh_token) {
              const { refreshAccessToken: refreshTikTokToken } = await import('@/lib/tiktok/oauth')
              const refreshed = await refreshTikTokToken(connectedAccount.refresh_token)
              accessToken = refreshed.access_token

              await prisma.connectedAccount.update({
                where: { id: connectedAccount.id },
                data: {
                  accessToken: encryptToken(refreshed.access_token),
                  refreshToken: refreshed.refresh_token ? encryptToken(refreshed.refresh_token) : connectedAccount.refresh_token ? encryptToken(connectedAccount.refresh_token) : null,
                  tokenExpiresAt: refreshed.expires_in
                    ? new Date(Date.now() + refreshed.expires_in * 1000)
                    : connectedAccount.token_expires_at
                      ? new Date(connectedAccount.token_expires_at)
                      : null,
                },
              })

              const retryResult = await publishVideoToTikTok(accessToken, videoUrl, caption || '')
              if (!retryResult.success) throw new Error(retryResult.error || 'Publish failed after token refresh')
              result.success = retryResult.success
              result.postId = retryResult.postId
              result.publishId = retryResult.publishId
            } else {
              throw new Error(result.error || 'Publish failed')
            }
          }

          const postUrl = getTikTokPostUrl(connectedAccount.account_name, result.postId)

          await prisma.publishLog.create({
            data: {
              contentId: item.id,
              connectedAccountId: connectedAccount.id,
              status: 'published',
              platformPostId: result.postId || result.publishId,
              platformPostUrl: postUrl,
              attemptedAt: new Date(),
            },
          })

          await prisma.content.update({
            where: { id: item.id },
            data: { status: 'published', publishedAt: new Date(), updatedAt: new Date() },
          })

          results.push({ contentId: item.id, status: 'published' })

          await notify(ownerId, {
            type: 'success',
            title: `Post published to ${label}`,
            body: (caption || '').slice(0, 120),
            link: postUrl ?? undefined,
          })
          return
        }

        const result =
          platform === 'instagram'
            ? await publishToInstagram(connectedAccount.account_id, accessToken, caption || '', mediaUrls?.[0])
            : await publishToFacebook(connectedAccount.account_id, accessToken, caption || '', mediaUrls)

        if (!result.success) {
          if (result.errorType === 'token_expired') {
            const refreshed = await refreshToken(accessToken)
            accessToken = refreshed.access_token

            await prisma.connectedAccount.update({
              where: { id: connectedAccount.id },
              data: {
                accessToken: encryptToken(refreshed.access_token),
                tokenExpiresAt: refreshed.expires_in
                  ? new Date(Date.now() + refreshed.expires_in * 1000)
                  : connectedAccount.token_expires_at
                    ? new Date(connectedAccount.token_expires_at)
                    : null,
              },
            })

            const retryResult =
              platform === 'instagram'
                ? await publishToInstagram(connectedAccount.account_id, accessToken, caption || '', mediaUrls?.[0])
                : await publishToFacebook(connectedAccount.account_id, accessToken, caption || '', mediaUrls)
            if (!retryResult.success) throw new Error(retryResult.error || 'Publish failed after token refresh')
            result.success = retryResult.success
            result.postId = retryResult.postId
            result.postUrl = retryResult.postUrl
          } else {
            throw new Error(result.error || 'Publish failed')
          }
        }

        const postUrl =
          platform === 'instagram'
            ? result.postUrl || `https://instagram.com/p/${result.postId}/`
            : getFacebookPostUrl(connectedAccount.account_id, result.postId!)

        await prisma.publishLog.create({
          data: {
            contentId: item.id,
            connectedAccountId: connectedAccount.id,
            status: 'published',
            platformPostId: result.postId,
            platformPostUrl: postUrl,
            attemptedAt: new Date(),
          },
        })

        await prisma.content.update({
          where: { id: item.id },
          data: { status: 'published', publishedAt: new Date(), updatedAt: new Date() },
        })

        results.push({ contentId: item.id, status: 'published' })

        await notify(ownerId, {
          type: 'success',
          title: `Post published to ${label}`,
          body: (caption || '').slice(0, 120),
          link: postUrl ?? undefined,
        })
      } catch (err) {
        const errorMsg = err instanceof Error ? err.message : 'Unknown error'

        await prisma.publishLog.create({
          data: {
            contentId: item.id,
            connectedAccountId: connectedAccount.id,
            status: 'failed',
            errorMessage: errorMsg,
            attemptedAt: new Date(),
          },
        })

        results.push({ contentId: item.id, status: 'failed', error: errorMsg })

        await notify(ownerId, {
          type: 'error',
          title: `Failed to publish to ${label}`,
          body: errorMsg,
        })
      }
    }

    await runWithConcurrency([...groups.entries()], MAX_CONCURRENT_ACCOUNT_GROUPS, async ([accountId, items]) => {
      const connectedAccount = accounts.find((a) => a.id === accountId)
      if (!connectedAccount) return
      for (const item of items) {
        await publishItem(connectedAccount, item)
      }
    })

    return {
      processed: results.filter((r) => r.status === 'published').length,
      deferred: results.filter((r) => r.status === 'skipped').length,
      errors: results.filter((r) => r.status === 'failed').map((r) => r.error!).filter(Boolean),
    }
  } finally {
    await releaseQueueLock(workspaceId)
  }
}

export type { PublishLog }
