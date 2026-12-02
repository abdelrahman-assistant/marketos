import { rpcPublic } from '@/lib/api-client'
import { connectLinkIp } from '@/lib/connect-link-client-ip'

const NO_STORE = { 'cache-control': 'no-store' }

export async function POST(request: Request) {
  let body: { token?: unknown; instance?: unknown } = {}
  try { body = await request.json() } catch { /* empty */ }
  const token = typeof body.token === 'string' ? body.token.slice(0, 80) : ''
  const instance = typeof body.instance === 'string' ? body.instance.slice(0, 120) : ''
  try {
    const r = await rpcPublic<{ ok: boolean; url?: string; nonce?: string; error?: string }>('connect-links', 'connectLinkStart', token, connectLinkIp(request.headers), { instance })
    if (!r?.ok || !r.url || !r.nonce) {
      const status = r?.error === 'limited' ? 429 : r?.error === 'instance' ? 400 : 404
      return Response.json({ error: r?.error || 'invalid' }, { status, headers: NO_STORE })
    }
    const h = new Headers(NO_STORE)
    h.append('set-cookie', `mos_cl=${r.nonce}; Path=/; Max-Age=1800; HttpOnly; SameSite=Lax${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`)
    return Response.json({ url: r.url }, { status: 200, headers: h })
  } catch {
    return Response.json({ error: 'failed' }, { status: 500, headers: NO_STORE })
  }
}
