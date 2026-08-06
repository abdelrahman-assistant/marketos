const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000
const MAX_CALLS_PER_WINDOW = 180

const callLog = new Map<string, number[]>()

export function trackPlatformCall(platform: string, at: number = Date.now()): void {
  const log = callLog.get(platform) || []
  const recent = log.filter((t) => at - t < RATE_LIMIT_WINDOW_MS)
  recent.push(at)
  callLog.set(platform, recent)
}

export function getCallsInWindow(platform: string, at: number = Date.now()): number {
  const log = callLog.get(platform) || []
  return log.filter((t) => at - t < RATE_LIMIT_WINDOW_MS).length
}

export function getRateLimitDelay(platform: string, at: number = Date.now()): number {
  const calls = getCallsInWindow(platform, at)
  if (calls >= MAX_CALLS_PER_WINDOW) {
    const oldest = callLog.get(platform)?.[0] || at
    return Math.max(1000, RATE_LIMIT_WINDOW_MS - (at - oldest))
  }
  return 0
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export interface BackoffOptions {
  maxRetries?: number
  baseDelayMs?: number
  maxDelayMs?: number
  jitter?: number
  isRetryable?: (err: unknown) => boolean
}

export async function retryWithBackoff<T>(fn: () => Promise<T>, options: BackoffOptions = {}): Promise<T> {
  const { maxRetries = 3, baseDelayMs = 1000, maxDelayMs = 30000, jitter = 0.3, isRetryable } = options
  let attempt = 0

  for (;;) {
    try {
      return await fn()
    } catch (err) {
      attempt++
      if (attempt > maxRetries) throw err
      if (isRetryable && !isRetryable(err)) throw err

      const exponential = Math.min(maxDelayMs, baseDelayMs * 2 ** (attempt - 1))
      const jitterAmount = exponential * jitter * (Math.random() * 2 - 1)
      await sleep(Math.max(100, Math.round(exponential + jitterAmount)))
    }
  }
}