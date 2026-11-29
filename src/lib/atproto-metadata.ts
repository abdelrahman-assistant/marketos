export const siteUrl = () => (process.env.NEXT_PUBLIC_APP_URL || 'https://marktos.online').replace(/\/$/, '')

export function blueskyClientMetadata() {
  const site = siteUrl()
  return {
    client_id: `${site}/api/oauth/client-metadata.json`,
    client_name: 'MarketOS',
    client_uri: site,
    redirect_uris: [`${site}/api/social/bluesky/callback`] as [string],
    scope: 'atproto transition:generic',
    grant_types: ['authorization_code', 'refresh_token'] as ['authorization_code', 'refresh_token'],
    response_types: ['code'] as ['code'],
    application_type: 'web' as const,
    token_endpoint_auth_method: 'none' as const,
    dpop_bound_access_tokens: true,
  }
}
