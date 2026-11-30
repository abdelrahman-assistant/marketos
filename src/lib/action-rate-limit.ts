// Simple in-memory rate limiter for sensitive server actions (login, signup,
// password reset). Per-key sliding window. Per-instance: good enough for a
// single container; move to Redis when running multiple replicas.

const WINDOW_MS = 10 * 60 * 1000 // 10 minutes
const MAX_ATTEMPTS = 10

const attempts = new Map<string, number[]>()

// Periodic cleanup so the map does not grow unbounded.
let lastSweep = 0
function sweep(now: number) {
  if (now - lastSweep < WINDOW_MS) return
  lastSweep = now
  for (const [key, log] of attempts) {
    const recent = log.filter((t) => now - t < WINDOW_MS)
    if (recent.length === 0) attempts.delete(key)
    else attempts.set(key, recent)
  }
}

/**
 * Returns true if the action is allowed for this key (e.g. email), false when
 * the key exceeded MAX_ATTEMPTS within the window.
 */
export function actionAllowed(key: string, now: number = Date.now()): boolean {
  sweep(now)
  const normalized = key.trim().toLowerCase()
  if (!normalized) return false
  const log = (attempts.get(normalized) || []).filter((t) => now - t < WINDOW_MS)
  if (log.length >= MAX_ATTEMPTS) {
    attempts.set(normalized, log)
    return false
  }
  log.push(now)
  attempts.set(normalized, log)
  return true
}

// ---- per-IP limiter (on top of per-key) ----
const ipAttempts = new Map<string, number[]>()
const IP_MAX = 30

/** Per-IP sliding window; `bucket` separates login/signup/reset/upload/publish. */
export function ipAllowed(bucket: string, ip: string, max: number = IP_MAX, windowMs: number = WINDOW_MS, now: number = Date.now()): boolean {
  if (!ip) return true
  const key = `${bucket}:${ip}`
  const log = (ipAttempts.get(key) || []).filter((t) => now - t < windowMs)
  if (ipAttempts.size > 20000) ipAttempts.clear()
  if (log.length >= max) { ipAttempts.set(key, log); return false }
  log.push(now)
  ipAttempts.set(key, log)
  return true
}

/** Client IP from the reverse proxy (nginx-proxy-manager sets X-Forwarded-For / X-Real-IP). */
export function clientIpFrom(get: (name: string) => string | null | undefined): string {
  const xff = get('x-forwarded-for')
  if (xff) return xff.split(',')[0].trim()
  return (get('x-real-ip') || '').trim()
}

export function securityLog(event: string, detail: Record<string, string | number | undefined> = {}) {
  console.warn('[security]', event, JSON.stringify(detail))
}
