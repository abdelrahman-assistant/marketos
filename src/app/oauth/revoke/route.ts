import { rpcPublic } from '@/lib/api-client'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'POST, OPTIONS',
  'access-control-allow-headers': 'content-type, authorization',
}

export async function POST(req: Request) {
  let input: Record<string, unknown> = {}
  try {
    const contentType = req.headers.get('content-type') || ''
    if (contentType.includes('application/json')) {
      input = (await req.json()) as Record<string, unknown>
    } else {
      const form = await req.formData()
      input = Object.fromEntries([...form.entries()].map(([k, v]) => [k, typeof v === 'string' ? v : '']))
    }
  } catch {
    /* RFC 7009: an unreadable request still answers 200 */
  }
  try {
    await rpcPublic('mcp', 'oauthRevoke', input)
  } catch {
    /* revocation is idempotent */
  }
  return new Response(null, { status: 200, headers: CORS })
}

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS })
}
