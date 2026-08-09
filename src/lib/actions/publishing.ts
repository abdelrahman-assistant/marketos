'use server'

import { requireUser, requireWorkspaceOwner, requireWorkspaceAccess } from '@/lib/actions/auth'
import { publishToFacebook, publishToInstagram, getFacebookPostUrl, validateContentLength, refreshToken, revokeToken } from '@/lib/meta/client'
import { encryptToken, decryptToken } from '@/lib/crypto'
import { assertAccountUsableForContent } from '@/lib/publishing/validation'
import type { ConnectedAccount, PublishLog, Content } from '@/types'

export async function getConnectedAccounts(workspaceId: string): Promise<ConnectedAccount[]> {
  await requireWorkspaceAccess(workspaceId)

  const { supabase } = await requireUser()

  const { data } = await supabase
    .from('connected_accounts')
    .select('*')
    .eq('workspace_id', workspaceId)
    .order('created_at', { ascending: false })

  const rows = (data as ConnectedAccount[]) || []

  return rows.map((account) => ({
    ...account,
    access_token: decryptToken(account.access_token) || '',
    refresh_token: decryptToken(account.refresh_token),
  }))
}

export async function disconnectAccount(id: string) {
  const { supabase } = await requireUser()

  const { data: account } = await supabase
    .from('connected_accounts')
    .select('*')
    .eq('id', id)
    .single()

  if (!account) throw new Error('Account not found')
  await requireWorkspaceOwner(account.workspace_id)

  const accessToken = decryptToken(account.access_token)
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

  const { error } = await supabase
    .from('connected_accounts')
    .delete()
    .eq('id', id)

  if (error) throw new Error(error.message)
}

export async function getPublishLogsByWorkspace(workspaceId: string): Promise<PublishLog[]> {
  await requireWorkspaceAccess(workspaceId)

  const { supabase } = await requireUser()

  const { data: contentIds } = await supabase
    .from('content')
    .select('id')
    .eq('workspace_id', workspaceId)
    .is('deleted_at', null)

  const ids = (contentIds || []).map((c: { id: string }) => c.id)

  if (ids.length === 0) return []

  const { data } = await supabase
    .from('publish_logs')
    .select('*')
    .in('content_id', ids)
    .order('attempted_at', { ascending: false })

  return (data as PublishLog[]) || []
}

export async function getPublishLogsForContent(contentId: string): Promise<PublishLog[]> {
  const { supabase } = await requireUser()

  const { data: content } = await supabase
    .from('content')
    .select('workspace_id')
    .eq('id', contentId)
    .single()

  if (!content) throw new Error('Content not found')
  await requireWorkspaceAccess(content.workspace_id)

  const { data } = await supabase
    .from('publish_logs')
    .select('*')
    .eq('content_id', contentId)
    .order('attempted_at', { ascending: false })

  return (data as PublishLog[]) || []
}

export async function getPublishableContent(workspaceId: string): Promise<Content[]> {
  await requireWorkspaceAccess(workspaceId)

  const { supabase } = await requireUser()

  const now = new Date().toISOString()
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()

  const { data } = await supabase
    .from('content')
    .select('*')
    .eq('workspace_id', workspaceId)
    .eq('status', 'scheduled')
    .is('deleted_at', null)
    .lte('scheduled_at', now)
    .gte('scheduled_at', sevenDaysAgo)

  return (data || []) as Content[]
}

export async function upsertPublishLog(log: {
  content_id: string
  connected_account_id: string
  status: PublishLog['status']
  platform_post_id?: string
  platform_post_url?: string
  error_message?: string
}) {
  const { supabase } = await requireUser()

  const { error } = await supabase
    .from('publish_logs')
    .insert({
      content_id: log.content_id,
      connected_account_id: log.connected_account_id,
      status: log.status,
      platform_post_id: log.platform_post_id || null,
      platform_post_url: log.platform_post_url || null,
      error_message: log.error_message || null,
    })

  if (error) throw new Error(error.message)
}

export async function publishSingleItem(contentId: string, workspaceId: string) {
  const { supabase } = await requireUser()

  const { data: content } = await supabase
    .from('content')
    .select('*')
    .eq('id', contentId)
    .single()

  if (!content) throw new Error('Content not found')

  const platform = content.platform as 'facebook' | 'instagram' | 'x' | 'tiktok'

  const accounts = await getConnectedAccounts(workspaceId)
  const connectedAccount = accounts.find((a) => a.status === 'connected' && a.platform === platform)

  if (!connectedAccount) {
    throw new Error(
      `No connected ${platformLabel(platform)} account. Connect one in Settings to publish to ${platformLabel(platform)}.`,
    )
  }

  const contentRecord = content as Content
  assertAccountUsableForContent(connectedAccount, contentRecord)

  const canRefreshToken = (platform === 'x' || platform === 'tiktok') && !!connectedAccount.refresh_token
  if (connectedAccount.token_expires_at && new Date(connectedAccount.token_expires_at).getTime() < Date.now() && !canRefreshToken) {
    throw new Error(`Your ${platformLabel(platform)} connection expired. Reconnect to publish.`)
  }

  try {
    const c = content as Content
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

        await supabase
          .from('connected_accounts')
          .update({
            access_token: encryptToken(refreshed.access_token),
            refresh_token: refreshed.refresh_token
              ? encryptToken(refreshed.refresh_token)
              : connectedAccount.refresh_token
                ? encryptToken(connectedAccount.refresh_token)
                : null,
            token_expires_at: refreshed.expires_in
              ? new Date(Date.now() + refreshed.expires_in * 1000).toISOString()
              : connectedAccount.token_expires_at,
          })
          .eq('id', connectedAccount.id)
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

      await supabase
        .from('content')
        .update({ status: 'published', published_at: new Date().toISOString(), updated_at: new Date().toISOString() })
        .eq('id', contentId)

      return { success: true, postUrl }
    }

    if (platform === 'tiktok') {
      const tokenExpired = !!connectedAccount.token_expires_at && new Date(connectedAccount.token_expires_at).getTime() < Date.now()
      if (tokenExpired && connectedAccount.refresh_token) {
        const { refreshAccessToken } = await import('@/lib/tiktok/oauth')
        const refreshed = await refreshAccessToken(connectedAccount.refresh_token)
        accessToken = refreshed.access_token

        await supabase
          .from('connected_accounts')
          .update({
            access_token: encryptToken(refreshed.access_token),
            refresh_token: refreshed.refresh_token
              ? encryptToken(refreshed.refresh_token)
              : connectedAccount.refresh_token
                ? encryptToken(connectedAccount.refresh_token)
                : null,
            token_expires_at: refreshed.expires_in
              ? new Date(Date.now() + refreshed.expires_in * 1000).toISOString()
              : connectedAccount.token_expires_at,
          })
          .eq('id', connectedAccount.id)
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

      await supabase
        .from('content')
        .update({ status: 'published', published_at: new Date().toISOString(), updated_at: new Date().toISOString() })
        .eq('id', contentId)

      return { success: true, postUrl }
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

    await supabase
      .from('content')
      .update({ status: 'published', published_at: new Date().toISOString(), updated_at: new Date().toISOString() })
      .eq('id', contentId)

    return { success: true, postUrl }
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
}) {
  const { supabase } = await requireUser()

  const { error } = await supabase
    .from('connected_accounts')
    .insert({
      workspace_id: params.workspace_id,
      platform: params.platform,
      account_name: params.account_name,
      account_id: params.account_id,
      access_token: encryptToken(params.access_token),
      refresh_token: params.refresh_token ? encryptToken(params.refresh_token) : null,
      token_expires_at: params.token_expires_at,
      status: 'connected',
    })

  if (error) throw new Error(error.message)
}
