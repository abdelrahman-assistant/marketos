export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const BASE = process.env.NEXT_PUBLIC_APP_URL || 'https://marktos.online'

export async function GET() {
  return Response.json(
    {
      resource: `${BASE}/mcp`,
      authorization_servers: [BASE],
      bearer_methods_supported: ['header'],
      scopes_supported: ['marketos'],
      resource_name: 'MarketOS',
    },
    { headers: { 'cache-control': 'public, max-age=300', 'access-control-allow-origin': '*' } },
  )
}
