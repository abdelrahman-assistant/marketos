import { rpcPublic } from '@/lib/api-client'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'POST, OPTIONS',
  'access-control-allow-headers': 'content-type, authorization',
}

export async function POST(req: Request) {
  let body: Record<string, unknown> = {}
  try {
    body = (await req.json()) as Record<string, unknown>
  } catch {
    return new Response(JSON.stringify({ error: 'invalid_client_metadata' }), {
      status: 400,
      headers: { ...CORS, 'content-type': 'application/json' },
    })
  }
  try {
    const client = await rpcPublic('mcp', 'oauthRegister', body)
    return new Response(JSON.stringify(client), {
      status: 201,
      headers: { ...CORS, 'content-type': 'application/json', 'cache-control': 'no-store' },
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'registration failed'
    return new Response(JSON.stringify({ error: 'invalid_client_metadata', error_description: message }), {
      status: 400,
      headers: { ...CORS, 'content-type': 'application/json' },
    })
  }
}

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS })
}
