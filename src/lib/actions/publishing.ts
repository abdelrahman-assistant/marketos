'use server'

import { requireUser, requireWorkspaceOwner } from '@/lib/actions/auth'
import { publishToFacebook, publishToInstagram, getFacebookPostUrl, validateContentLength, refreshToken } from '@/lib/meta/client'
import type { ConnectedAccount, PublishLog, Content } from '@/types'

export async function getConnectedAccounts(workspaceId: string): Promise<ConnectedAccount[]> {
  await requireWorkspaceOwner(workspaceId)

  const { supabase } = await requireUser()

  const { data } = await supabase
    .from('connected_accounts')
    .select('*')
    .eq('workspace_id', workspaceId)
    .order('created_at', { ascending: false })

  return (data as ConnectedAccount[]) || []
}

export async function disconnectAccount(id: string) {
  const { supabase } = await requireUser()

  const { data: account } = await supabase
    .from('connected_accounts')
    .select('workspace_id')
    .eq('id', id)
    .single()

  if (!account) throw new Error('Account not found')
  await requireWorkspaceOwner(account.workspace_id)

  const { error } = await supabase
    .from('connected_accounts')
    .delete()
    .eq('id', id)

  if (error) throw new Error(error.message)
}

export async function getPublishLogsByWorkspace(workspaceId: string): Promise<PublishLog[]> {
  await requireWorkspaceOwner(workspaceId)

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
  await requireWorkspaceOwner(content.workspace_id)

  const { data } = await supabase
    .from('publish_logs')
    .select('*')
    .eq('content_id', contentId)
    .order('attempted_at', { ascending: false })

  return (data as PublishLog[]) || []
}

export async function getPublishableContent(workspaceId: string): Promise<Content[]> {
  await requireWorkspaceOwner(workspaceId)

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

  const platform = content.platform as 'facebook' | 'instagram'

  const accounts = await getConnectedAccounts(workspaceId)
  const connectedAccount = accounts.find((a) => a.status === 'connected' && a.platform === platform)

  if (!connectedAccount) {
    throw new Error(
      `No connected ${platform === 'instagram' ? 'Instagram' : 'Facebook'} account. Connect one in Settings to publish to ${platform === 'instagram' ? 'Instagram' : 'Facebook'}.`,
    )
  }

  if (connectedAccount.token_expires_at && new Date(connectedAccount.token_expires_at).getTime() < Date.now()) {
    throw new Error(`Your ${platform === 'instagram' ? 'Instagram' : 'Facebook'} connection expired. Reconnect to publish.`)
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

export async function storeConnectedAccount(params: {
  workspace_id: string
  platform: 'facebook' | 'instagram'
  account_name: string
  account_id: string
  access_token: string
  token_expires_at: string | null
}) {
  const { supabase } = await requireUser()

  const { error } = await supabase
    .from('connected_accounts')
    .insert({ ...params, status: 'connected' })

  if (error) throw new Error(error.message)
}
