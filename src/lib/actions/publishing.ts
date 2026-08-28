'use server'

import { prisma } from '@/lib/prisma'
import { requireUser, requireWorkspaceOwner, requireWorkspaceAccess } from '@/lib/actions/auth'
import { publishToFacebook, publishToInstagram, getFacebookPostUrl, validateContentLength, refreshToken, revokeToken } from '@/lib/meta/client'
import { encryptToken, decryptToken } from '@/lib/crypto'
import { assertAccountUsableForContent } from '@/lib/publishing/validation'
import { mapContent, mapPublishLog } from '@/lib/mappers'
import type { ConnectedAccount, PublishLog, Content } from '@/types'

export async function getConnectedAccounts(workspaceId: string): Promise<ConnectedAccount[]> {
  await requireWorkspaceAccess(workspaceId)
  const { user } = await requireUser()

  const accounts = await prisma.connectedAccount.findMany({
    where: { workspaceId },
    orderBy: { createdAt: 'desc' },
  })

  return accounts.map((account) => ({
    id: account.id,
    workspace_id: account.workspaceId,
    platform: account.platform as ConnectedAccount['platform'],
    account_name: account.accountName,
    account_id: account.accountId,
    access_token: decryptToken(account.accessToken) || '',
    refresh_token: decryptToken(account.refreshToken),
    token_expires_at: account.tokenExpiresAt ? account.tokenExpiresAt.toISOString() : null,
    status: account.status as ConnectedAccount['status'],
    created_at: account.createdAt.toISOString(),
    updated_at: account.updatedAt.toISOString(),
  }))
}

export async function disconnectAccount(id: string): Promise<void> {
  const { user } = await requireUser()

  const account = await prisma.connectedAccount.findUnique({ where: { id } })
  if (!account) throw new Error('Account not found')
  await requireWorkspaceOwner(account.workspaceId)

  const accessToken = decryptToken(account.accessToken)
  if (accessToken) {
    try {
      if (account.platform === 'x') {
        const { revokeXToken } = await import('@/lib/x/oauth')
        await revokeXToken(accessToken)
      } else if (account.platform === 'tiktok') {
        const { revokeTikTokToken } = await import('@/lib/tiktok/oauth')
        await revokeTikTokToken(accessToken)
      } else {
        await revokeToken(accessToken)
      }
    } catch (err) {
      console.error('Failed to revoke token during disconnect:', err)
    }
  }

  await prisma.connectedAccount.delete({ where: { id } })
}

export async function getPublishLogsByWorkspace(workspaceId: string): Promise<PublishLog[]> {
  await requireWorkspaceAccess(workspaceId)
  const { user } = await requireUser()

  const contentIds = await prisma.content.findMany({
    where: { workspaceId, deletedAt: null },
    select: { id: true },
  })
  const ids = contentIds.map((c) => c.id)
  if (ids.length === 0) return []

  const logs = await prisma.publishLog.findMany({
    where: { contentId: { in: ids } },
    orderBy: { attemptedAt: 'desc' },
  })
  return logs.map(mapPublishLog)
}

export async function getPublishLogsForContent(contentId: string): Promise<PublishLog[]> {
  const { user } = await requireUser()

  const content = await prisma.content.findUnique({
    where: { id: contentId },
    select: { workspaceId: true },
  })
  if (!content) throw new Error('Content not found')
  await requireWorkspaceAccess(content.workspaceId)

  const logs = await prisma.publishLog.findMany({
    where: { contentId },
    orderBy: { attemptedAt: 'desc' },
  })
  return logs.map(mapPublishLog)
}

export async function getPublishableContent(workspaceId: string): Promise<Content[]> {
  await requireWorkspaceAccess(workspaceId)
  const { user } = await requireUser()

  const now = new Date()
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)

  const items = await prisma.content.findMany({
    where: {
      workspaceId,
      status: 'scheduled',
      deletedAt: null,
      scheduledAt: { lte: now, gte: sevenDaysAgo },
    },
  })
  return items.map(mapContent)
}

export async function upsertPublishLog(log: {
  content_id: string
  connected_account_id: string
  status: PublishLog['status']
  platform_post_id?: string
  platform_post_url?: string
  error_message?: string
}): Promise<void> {
  const { user } = await requireUser()

  await prisma.publishLog.create({
    data: {
      contentId: log.content_id,
      connectedAccountId: log.connected_account_id,
      status: log.status,
      platformPostId: log.platform_post_id || null,
      platformPostUrl: log.platform_post_url || null,
      errorMessage: log.error_message || null,
      attemptedAt: new Date(),
    },
  })
}

export async function publishSingleItem(contentId: string, workspaceId: string): Promise<{ success: boolean; postUrl: string }> {
  const { user } = await requireUser()

  const content = await prisma.content.findUnique({ where: { id: contentId } })
  if (!content) throw new Error('Content not found')

  const platform = content.platform as 'facebook' | 'instagram' | 'x' | 'tiktok'

  const accounts = await getConnectedAccounts(workspaceId)
  const connectedAccount = accounts.find((a) => a.status === 'connected' && a.platform === platform)

  if (!connectedAccount) {
    throw new Error(
      `No connected ${platformLabel(platform)} account. Connect one in Settings to publish to ${platformLabel(platform)}.`,
    )
  }

  const contentRecord = mapContent(content)
  assertAccountUsableForContent(connectedAccount, contentRecord)

  const canRefreshToken = (platform === 'x' || platform === 'tiktok') && !!connectedAccount.refresh_token
  if (connectedAccount.token_expires_at && new Date(connectedAccount.token_expires_at).getTime() < Date.now() && !canRefreshToken) {
    throw new Error(`Your ${platformLabel(platform)} connection expired. Reconnect to publish.`)
  }

  try {
    const c = contentRecord
    const caption = c.caption || ''

    const lengthError = validateContentLength(platform, caption, c.title)
    if (lengthError) throw new Error(lengthError)

    const mediaUrls = c.media_urls
    if (platform === 'instagram' && (!mediaUrls || mediaUrls.length === 0)) {
      throw new Error('Instagram requires media (image or video) to publish')
    }

    await upsertPublishLog({
      content_id: contentId,
      connected_account_id: connectedAccount.id,
      status: 'publishing',
    })

    let accessToken = connectedAccount.access_token

    if (platform === 'x') {
      const tokenExpired = !!connectedAccount.token_expires_at && new Date(connectedAccount.token_expires_at).getTime() < Date.now()
      if (tokenExpired && connectedAccount.refresh_token) {
        const { refreshAccessToken } = await import('@/lib/x/oauth')
        const refreshed = await refreshAccessToken(connectedAccount.refresh_token)
        accessToken = refreshed.access_token

        await prisma.connectedAccount.update({
          where: { id: connectedAccount.id },
          data: {
            accessToken: encryptToken(refreshed.access_token),
            refreshToken: refreshed.refresh_token
              ? encryptToken(refreshed.refresh_token)
              : connectedAccount.refresh_token
                ? encryptToken(connectedAccount.refresh_token)
                : null,
            tokenExpiresAt: refreshed.expires_in
              ? new Date(Date.now() + refreshed.expires_in * 1000)
              : connectedAccount.token_expires_at
                ? new Date(connectedAccount.token_expires_at)
                : null,
          },
        })
      }
      const { publishTweet } = await import('@/lib/x/client')
      const result = await publishTweet(accessToken, caption)
      if (!result.success) {
        if (result.errorType === 'token_expired' && connectedAccount.refresh_token) {
          const { refreshAccessToken } = await import('@/lib/x/oauth')
          try {
            const refreshed = await refreshAccessToken(connectedAccount.refresh_token)
            accessToken = refreshed.access_token
            const retryResult = await publishTweet(accessToken, caption)
            if (!retryResult.success) throw new Error(retryResult.error || 'Publish failed after token refresh')
            result.success = retryResult.success
            result.tweetId = retryResult.tweetId
            result.tweetUrl = retryResult.tweetUrl
          } catch {
            throw new Error('Your X connection expired. Reconnect to publish.')
          }
        } else {
          throw new Error(result.error || 'Publish failed')
        }
      }

      const postUrl = result.tweetUrl || (result.tweetId ? `https://x.com/i/web/status/${result.tweetId}` : '')

      await upsertPublishLog({
        content_id: contentId,
        connected_account_id: connectedAccount.id,
        status: 'published',
        platform_post_id: result.tweetId!,
        platform_post_url: postUrl,
      })

      await prisma.content.update({
        where: { id: contentId },
        data: { status: 'published', publishedAt: new Date(), updatedAt: new Date() },
      })

      return { success: true, postUrl: postUrl ?? '' }
    }

    if (platform === 'tiktok') {
      const tokenExpired = !!connectedAccount.token_expires_at && new Date(connectedAccount.token_expires_at).getTime() < Date.now()
      if (tokenExpired && connectedAccount.refresh_token) {
        const { refreshAccessToken } = await import('@/lib/tiktok/oauth')
        const refreshed = await refreshAccessToken(connectedAccount.refresh_token)
        accessToken = refreshed.access_token

        await prisma.connectedAccount.update({
          where: { id: connectedAccount.id },
          data: {
            accessToken: encryptToken(refreshed.access_token),
            refreshToken: refreshed.refresh_token
              ? encryptToken(refreshed.refresh_token)
              : connectedAccount.refresh_token
                ? encryptToken(connectedAccount.refresh_token)
                : null,
            tokenExpiresAt: refreshed.expires_in
              ? new Date(Date.now() + refreshed.expires_in * 1000)
              : connectedAccount.token_expires_at
                ? new Date(connectedAccount.token_expires_at)
                : null,
          },
        })
      }

      const videoUrl = findVideoUrl(mediaUrls)
      if (!videoUrl) throw new Error('TikTok requires a video to publish')

      const { publishVideoToTikTok, getTikTokPostUrl } = await import('@/lib/tiktok/client')
      const result = await publishVideoToTikTok(accessToken, videoUrl, caption)

      if (!result.success) {
        if (result.errorType === 'token_expired' && connectedAccount.refresh_token) {
          const { refreshAccessToken } = await import('@/lib/tiktok/oauth')
          try {
            const refreshed = await refreshAccessToken(connectedAccount.refresh_token)
            accessToken = refreshed.access_token
            const retryResult = await publishVideoToTikTok(accessToken, videoUrl, caption)
            if (!retryResult.success) throw new Error(retryResult.error || 'Publish failed after token refresh')
            result.success = retryResult.success
            result.postId = retryResult.postId
            result.publishId = retryResult.publishId
          } catch {
            throw new Error('Your TikTok connection expired. Reconnect to publish.')
          }
        } else {
          throw new Error(result.error || 'Publish failed')
        }
      }

      const postUrl = getTikTokPostUrl(connectedAccount.account_name, result.postId)

      await upsertPublishLog({
        content_id: contentId,
        connected_account_id: connectedAccount.id,
        status: 'published',
        platform_post_id: result.postId || result.publishId || undefined,
        platform_post_url: postUrl ?? undefined,
      })

      await prisma.content.update({
        where: { id: contentId },
        data: { status: 'published', publishedAt: new Date(), updatedAt: new Date() },
      })

      return { success: true, postUrl: postUrl ?? '' }
    }

    const result = platform === 'instagram' ? await publishToInstagram(connectedAccount.account_id, accessToken, caption, mediaUrls?.[0])
      : await publishToFacebook(connectedAccount.account_id, accessToken, caption, mediaUrls)

    if (!result.success) {
      if (result.errorType === 'token_expired') {
        try {
          const refreshed = await refreshToken(accessToken)
          accessToken = refreshed.access_token
          const retryResult = platform === 'instagram'
            ? await publishToInstagram(connectedAccount.account_id, accessToken, caption, mediaUrls?.[0])
            : await publishToFacebook(connectedAccount.account_id, accessToken, caption, mediaUrls)
          if (!retryResult.success) throw new Error(retryResult.error || 'Publish failed after token refresh')
          result.success = retryResult.success
          result.postId = retryResult.postId
          result.postUrl = retryResult.postUrl
        } catch {
          throw new Error('Your Facebook connection expired. Reconnect to publish.')
        }
      } else {
        throw new Error(result.error || 'Publish failed')
      }
    }

    const postUrl = platform === 'instagram'
      ? (result.postUrl || `https://instagram.com/p/${result.postId}/`)
      : getFacebookPostUrl(connectedAccount.account_id, result.postId!)

    await upsertPublishLog({
      content_id: contentId,
      connected_account_id: connectedAccount.id,
      status: 'published',
      platform_post_id: result.postId!,
      platform_post_url: postUrl,
    })

    await prisma.content.update({
      where: { id: contentId },
      data: { status: 'published', publishedAt: new Date(), updatedAt: new Date() },
    })

    return { success: true, postUrl: postUrl ?? '' }
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : 'Unknown error'

    await upsertPublishLog({
      content_id: contentId,
      connected_account_id: connectedAccount.id,
      status: 'failed',
      error_message: errorMsg,
    })

    throw err
  }
}

const VIDEO_EXT_REGEX = /\.(mp4|webm|mov|m4v|avi|mkv)(\?|$)/i

function findVideoUrl(mediaUrls: string[] | null | undefined): string | null {
  if (!mediaUrls || mediaUrls.length === 0) return null
  return mediaUrls.find((url) => VIDEO_EXT_REGEX.test(url)) ?? null
}

function platformLabel(platform: string): string {
  switch (platform) {
    case 'x': return 'X'
    case 'tiktok': return 'TikTok'
    case 'instagram': return 'Instagram'
    default: return 'Facebook'
  }
}

export async function storeConnectedAccount(params: {
  workspace_id: string
  platform: 'facebook' | 'instagram' | 'x' | 'tiktok'
  account_name: string
  account_id: string
  access_token: string
  token_expires_at: string | null
  refresh_token?: string | null
}): Promise<void> {
  const { user } = await requireUser()

  await prisma.connectedAccount.create({
    data: {
      workspaceId: params.workspace_id,
      userId: user.id,
      platform: params.platform,
      accountName: params.account_name,
      accountId: params.account_id,
      accessToken: encryptToken(params.access_token),
      refreshToken: params.refresh_token ? encryptToken(params.refresh_token) : null,
      tokenExpiresAt: params.token_expires_at ? new Date(params.token_expires_at) : null,
      status: 'connected',
    },
  })
}
