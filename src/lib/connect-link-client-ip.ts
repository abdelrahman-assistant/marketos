/** Client IP behind the reverse proxy: the address the proxy itself appended (last hop), never a client-supplied first entry. */
export function connectLinkIp(h: Headers): string {
  const real = (h.get('x-real-ip') || '').trim()
  if (real) return real.slice(0, 64)
  const xff = (h.get('x-forwarded-for') || '').split(',').map((s) => s.trim()).filter(Boolean)
  return (xff[xff.length - 1] || 'unknown').slice(0, 64)
}
