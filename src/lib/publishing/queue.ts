import { getConnectedAccounts, getPublishableContent, upsertPublishLog } from '@/lib/actions/publishing'
import { updateContent } from '@/lib/actions/content'
import { publishToFacebook, publishToInstagram, getFacebookPostUrl } from '@/lib/meta/client'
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

    try {
      await upsertPublishLog({
        content_id: item.id,
        connected_account_id: connectedAccount.id,
        status: 'publishing',
      })

      const caption = item.caption || item.title
      if (!caption) {
        throw new Error('Content has no caption or title')
      }

      const mediaUrls = (item as { media_urls?: string[] }).media_urls
      const result = connectedAccount.platform === 'instagram'
        ? await publishToInstagram(connectedAccount.account_id, connectedAccount.access_token, caption, mediaUrls?.[0])
        : await publishToFacebook(connectedAccount.account_id, connectedAccount.access_token, caption, mediaUrls)

      if (!result.success) throw new Error(result.error || 'Publish failed')

      const postUrl = connectedAccount.platform === 'instagram'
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
