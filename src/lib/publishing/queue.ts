import { getConnectedAccounts, getPublishableContent, upsertPublishLog } from '@/lib/actions/publishing'
import { updateContent } from '@/lib/actions/content'
import { publishToFacebook, publishToInstagram, getFacebookPostUrl, validateContentLength, refreshToken } from '@/lib/meta/client'
import type { ConnectedAccount } from '@/types'

function getConnectedAccount(accounts: ConnectedAccount[], platform?: string) {
  if (platform) {
    return accounts.find((a) => a.platform === platform && a.status === 'connected')
  }
  return (
    accounts.find((a) => a.platform === 'facebook' && a.status === 'connected') ||
    accounts.find((a) => a.platform === 'instagram' && a.status === 'connected')
  )
}

function isTokenExpired(account: ConnectedAccount): boolean {
  if (!account.token_expires_at) return false
  const expiry = new Date(account.token_expires_at)
  return expiry.getTime() < Date.now()
}

export async function processPublishingQueue(workspaceId: string) {
  const accounts = await getConnectedAccounts(workspaceId)
  const items = await getPublishableContent(workspaceId)

  if (items.length === 0) {
    return { processed: 0, errors: [] }
  }

  const results: { contentId: string; status: string; error?: string }[] = []

  for (const item of items) {
    const itemPlatform = (item as { platform?: string }).platform
    const connectedAccount = getConnectedAccount(accounts, itemPlatform)

    if (!connectedAccount) {
      results.push({ contentId: item.id, status: 'failed', error: 'No connected account for this platform' })
      continue
    }

    if (isTokenExpired(connectedAccount)) {
      results.push({ contentId: item.id, status: 'failed', error: 'Your Facebook connection expired. Reconnect to publish.' })
      continue
    }

    try {
      const caption = item.caption || item.title
      if (!caption) {
        throw new Error('Content has no caption or title')
      }

      const platform = connectedAccount.platform
      const lengthError = validateContentLength(platform, caption, item.title)
      if (lengthError) {
        throw new Error(lengthError)
      }

      const mediaUrls = (item as { media_urls?: string[] }).media_urls
      if (platform === 'instagram' && (!mediaUrls || mediaUrls.length === 0)) {
        throw new Error('Instagram requires media (image or video) to publish')
      }

      await upsertPublishLog({
        content_id: item.id,
        connected_account_id: connectedAccount.id,
        status: 'publishing',
      })

      let accessToken = connectedAccount.access_token

      const result = platform === 'instagram'
        ? await publishToInstagram(connectedAccount.account_id, accessToken, caption, mediaUrls?.[0])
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
        content_id: item.id,
        connected_account_id: connectedAccount.id,
        status: 'published',
        platform_post_id: result.postId!,
        platform_post_url: postUrl,
      })

      await updateContent(item.id, {
        status: 'published' as const,
        published_at: new Date().toISOString(),
      })

      results.push({ contentId: item.id, status: 'published' })
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Unknown error'

      await upsertPublishLog({
        content_id: item.id,
        connected_account_id: connectedAccount.id,
        status: 'failed',
        error_message: errorMsg,
      })

      results.push({ contentId: item.id, status: 'failed', error: errorMsg })
    }
  }

  return {
    processed: results.filter((r) => r.status === 'published').length,
    errors: results.filter((r) => r.status === 'failed').map((r) => r.error!).filter(Boolean),
  }
}
