import type { PlatformOption } from '@/types'

export type CheckIssue = { level: 'error' | 'warn'; text: string; n?: number }
export type ChannelCheck = { platform: string; issues: CheckIssue[]; ready: boolean }

const LIMITS: Record<string, number> = { facebook: 63206, instagram: 2200, x: 280, linkedin: 3000, linkedin_page: 3000, telegram: 4096, threads: 500, tiktok: 2200, mastodon: 500, discord: 2000, slack: 4000, bluesky: 300 }
const NEEDS_MEDIA = ['instagram', 'tiktok', 'youtube', 'pinterest']
const VIDEO_ONLY = ['youtube']
/** The publish step sends at most this many files per post. */
export const MAX_FILES_SENT = 4

export type CheckInput = {
  platform: string
  caption: string
  videos: number
  images: number
  option?: PlatformOption
  /** True when a connected, active account exists for the channel. */
  connected: boolean
  blockReason?: string | null
  sharedFirstComment?: string
  /** What the browser read from each attached file. */
  files?: { kind: 'image' | 'video'; w: number; h: number; duration?: number; bytes?: number }[]
}

/** Message keys are English phrases; the page translates them. */
export function checkChannel(i: CheckInput): ChannelCheck {
  const issues: CheckIssue[] = []
  const err = (text: string, n?: number) => issues.push({ level: 'error', text, n })
  const warn = (text: string, n?: number) => issues.push({ level: 'warn', text, n })
  const media = i.videos + i.images
  const text = i.caption.trim()
  if (!i.connected) err('No connected account for this channel')
  else if (i.blockReason) err(i.blockReason)
  if (!text && media === 0) err('Write a caption or add media')
  const lim = LIMITS[i.platform]
  if (lim && i.caption.length > lim) err('Caption is too long by', i.caption.length - lim)
  if (NEEDS_MEDIA.includes(i.platform) && media === 0) err('This channel needs a photo or video')
  if (VIDEO_ONLY.includes(i.platform) && media > 0 && i.videos === 0) err('This channel needs a video')
  if (i.videos > 1) err('Only one video per post is supported')
  if (i.videos > 0 && i.images > 0) warn('A video and photos in one post: only the video is sent')
  if (media > MAX_FILES_SENT) warn('Only the first 4 files are sent. Extra files are left out')
  if (i.platform === 'tiktok' && media > 0 && !i.option?.settings?.privacy) err('Choose who can watch on TikTok')
  if (i.platform === 'x' && i.videos + i.images > 4) warn('X allows up to 4 files')
  for (const f of i.files ?? []) {
    if (!f.w || !f.h) continue
    const r = f.w / f.h
    if (i.platform === 'instagram' && f.kind === 'image' && (r < 0.8 || r > 1.91)) { warn('Instagram photos must be between 4:5 and 1.91:1. Crop the photo'); break }
  }
  for (const f of i.files ?? []) {
    if (i.platform === 'tiktok' && f.kind === 'video' && f.w > f.h) { warn('TikTok works best with vertical video (9:16)'); break }
  }
  for (const f of i.files ?? []) {
    if (i.platform === 'x' && f.kind === 'image' && (f.bytes ?? 0) > 5 * 1024 * 1024) { warn('X images should be under 5 MB'); break }
    if (i.platform === 'x' && f.kind === 'video' && (f.duration ?? 0) > 140) { warn('X videos longer than 2:20 may be refused'); break }
  }
  const fc = (i.option?.firstComment || i.sharedFirstComment || '').length
  if (fc > 1000) err('First comment is too long by', fc - 1000)
  if (i.platform === 'youtube') {
    const title = String(i.option?.settings?.ytTitle || '') || text.split('\n')[0]
    if (!title.trim()) err('YouTube needs a title')
    else if (title.length > 100) err('YouTube title is too long by', title.length - 100)
  }
  return { platform: i.platform, issues, ready: !issues.some((x) => x.level === 'error') }
}
