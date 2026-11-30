import { rpcPublic } from '@/lib/api-client'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'POST, OPTIONS',
  'access-control-allow-headers': 'content-type, authorization',
}

const OAUTH_ERRORS = new Set(['invalid_request', 'invalid_grant', 'invalid_client', 'unsupported_grant_type'])

function oauthError(code: string, description?: string) {
  const known = OAUTH_ERRORS.has(code) ? code : 'invalid_request'
  return new Response(JSON.stringify({ error: known, error_description: description ?? code }), {
    status: known === 'invalid_client' ? 401 : 400,
    headers: { ...CORS, 'content-type': 'application/json', 'cache-control': 'no-store' },
  })
}

export async function POST(req: Request) {
  const contentType = req.headers.get('content-type') || ''
  let input: Record<string, unknown> = {}
  try {
    if (contentType.includes('application/json')) {
      input = (await req.json()) as Record<string, unknown>
    } else {
      const form = await req.formData()
      input = Object.fromEntries([...form.entries()].map(([k, v]) => [k, typeof v === 'string' ? v : '']))
    }
  } catch {
    return oauthError('invalid_request', 'Unreadable body')
  }

  try {
    const tokens = await rpcPublic('mcp', 'oauthToken', input)
    return new Response(JSON.stringify(tokens), {
      status: 200,
      headers: { ...CORS, 'content-type': 'application/json', 'cache-control': 'no-store' },
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'token request failed'
    return oauthError(message, message)
  }
}

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS })
}
