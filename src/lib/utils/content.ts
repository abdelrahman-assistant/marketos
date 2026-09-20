/**
 * Generic content-length validation against per-platform character limits.
 * Relocated from the removed Meta connector (`src/lib/meta`) — the post
 * studio (kept surface) uses this for caption/title length checks.
 */
const PLATFORM_LIMITS: Record<string, { caption: number; title?: number }> = {
  facebook: { caption: 63206 },
  instagram: { caption: 2200 },
  linkedin: { caption: 3000 },
  x: { caption: 280 },
  threads: { caption: 500 },
  tiktok: { caption: 2200 },
}

export function validateContentLength(platform: string, caption: string, title?: string): string | null {
  const limits = PLATFORM_LIMITS[platform]
  if (!limits) return null
  if (caption.length > limits.caption) {
    return `Content exceeds the ${platform} character limit of ${limits.caption.toLocaleString()} characters (currently ${caption.length}).`
  }
  if (limits.title && title && title.length > limits.title) {
    return `Title exceeds the ${platform} limit of ${limits.title.toLocaleString()} characters.`
  }
  return null
}
