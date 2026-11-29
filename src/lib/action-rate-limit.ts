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
