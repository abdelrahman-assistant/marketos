import { createHmac, timingSafeEqual } from 'crypto'

const SECRET = process.env.JWT_SECRET || 'dev-secret-key-change-in-production'
export const UPLOAD_URL_RE = /^\/uploads\/([A-Za-z0-9._-]+)$/

function mac(name: string, exp: number): string {
  return createHmac('sha256', SECRET).update(`upload:${name}:${exp}`).digest('base64url')
}

/** Short-lived signed URL for a /uploads/<name> path (used on public share pages). */
export function signUploadUrl(url: string, ttlSeconds = 6 * 3600): string {
  const m = UPLOAD_URL_RE.exec(url)
  if (!m) return url
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds
  return `${url}?e=${exp}&s=${mac(m[1], exp)}`
}

export function verifyUploadSignature(name: string, e: string | null, s: string | null): boolean {
  if (!e || !s) return false
  const exp = Number(e)
  if (!Number.isFinite(exp) || exp < Date.now() / 1000) return false
  const a = Buffer.from(mac(name, exp))
  const b = Buffer.from(s)
  return a.length === b.length && timingSafeEqual(a, b)
}

/** Walk a result and sign every /uploads/<name> string. */
export function signUploadsDeep<T>(value: T): T {
  if (typeof value === 'string') return signUploadUrl(value) as unknown as T
  if (Array.isArray(value)) return value.map(signUploadsDeep) as unknown as T
  if (value && typeof value === 'object' && !(value instanceof Date)) {
    const out: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) out[k] = signUploadsDeep(v)
    return out as T
  }
  return value
}
