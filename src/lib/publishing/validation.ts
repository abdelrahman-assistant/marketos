import type { ConnectedAccount, Content } from '@/types'

export function assertAccountUsableForContent(account: ConnectedAccount, content: Pick<Content, 'id' | 'workspace_id' | 'platform'>): void {
  if (account.workspace_id !== content.workspace_id) {
    throw new Error(
      'This connected account belongs to a different workspace. Switch to the owning workspace to publish with it.',
    )
  }

  if (account.platform !== content.platform) {
    throw new Error(
      `The connected account (${account.platform}) does not match the content platform (${content.platform}).`,
    )
  }

  if (account.status !== 'connected') {
    const label = platformLabel(account.platform)
    throw new Error(`Your ${label} connection is not active. Reconnect it in Settings to publish.`)
  }
}

function platformLabel(platform: string): string {
  switch (platform) {
    case 'x': return 'X'
    case 'tiktok': return 'TikTok'
    case 'instagram': return 'Instagram'
    default: return 'Facebook'
  }
}

export function getAccountExpiryLabel(account: Pick<ConnectedAccount, 'token_expires_at'>): {
  state: 'expired' | 'expiring' | 'ok'
  message: string
} | null {
  if (!account.token_expires_at) return null

  const expiry = new Date(account.token_expires_at)
  const now = Date.now()
  const msLeft = expiry.getTime() - now

  if (msLeft <= 0) {
    return { state: 'expired', message: 'Token expired — reconnect to keep publishing.' }
  }

  const daysLeft = msLeft / (24 * 60 * 60 * 1000)
  if (daysLeft <= 7) {
    return {
      state: 'expiring',
      message: `Token expires ${expiry.toLocaleDateString()} — reconnect soon to avoid interruptions.`,
    }
  }

  return null
}

export function isTokenExpiring(account: ConnectedAccount): boolean {
  const label = getAccountExpiryLabel(account)
  return label !== null && label.state !== 'ok'
}
