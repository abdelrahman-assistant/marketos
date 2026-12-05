import { redis } from '@/lib/redis'

/**
 * Small shared JSON cache on Redis. The app runs two Node workers, so an
 * in-memory cache is only half a cache: a visit that lands on the other worker
 * pays the full provider cost again. Everything here fails open — a cache
 * problem must never break a page.
 */
export async function cacheGetJson<T>(key: string): Promise<T | null> {
  try {
    const raw = await redis.get(key)
    if (!raw) return null
    return JSON.parse(raw) as T
  } catch {
    return null
  }
}

export async function cacheSetJson(key: string, value: unknown, ttlSeconds: number): Promise<void> {
  try {
    await redis.set(key, JSON.stringify(value), 'EX', Math.max(1, Math.round(ttlSeconds)))
  } catch {
    /* cache is best effort */
  }
}

export async function cacheDel(key: string): Promise<void> {
  try {
    await redis.del(key)
  } catch {
    /* cache is best effort */
  }
}
