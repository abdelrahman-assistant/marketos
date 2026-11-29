import { blueskyClientMetadata } from '@/lib/atproto-metadata'

export const dynamic = 'force-dynamic'

export async function GET() {
  return Response.json(blueskyClientMetadata(), { headers: { 'cache-control': 'public, max-age=300' } })
}
