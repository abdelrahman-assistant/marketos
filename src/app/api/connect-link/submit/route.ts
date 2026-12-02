import { rpcPublic } from '@/lib/api-client'
import { connectLinkIp } from '@/lib/connect-link-client-ip'

const NO_STORE = { 'cache-control': 'no-store' }

export async function POST(request: Request) {
  let body: { token?: unknown; chat?: unknown; handle?: unknown; appPassword?: unknown } = {}
  try { body = await request.json() } catch { /* empty */ }
  const s = (v: unknown, n: number) => (typeof v === 'string' ? v.slice(0, n) : '')
  try {
    const r = await rpcPublic<{ ok: boolean; handle?: string; error?: string; message?: string }>('connect-links', 'connectLinkSubmit', s(body.token, 80), connectLinkIp(request.headers), {
      chat: s(body.chat, 300), handle: s(body.handle, 253), appPassword: s(body.appPassword, 100),
    })
    if (!r?.ok) {
      const status = r?.error === 'limited' ? 429 : r?.error === 'verify' ? 400 : 404
      return Response.json({ error: r?.error || 'invalid', message: r?.error === 'verify' ? r.message : undefined }, { status, headers: NO_STORE })
    }
    return Response.json({ ok: true }, { status: 200, headers: NO_STORE })
  } catch {
    return Response.json({ error: 'failed' }, { status: 500, headers: NO_STORE })
  }
}
