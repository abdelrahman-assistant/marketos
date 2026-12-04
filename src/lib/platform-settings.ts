/**
 * Per-channel publishing settings the editor can set. Every key here maps to a field
 * Upload-Post documents for that platform (see uploadpost.ts applySettings). The client
 * renders the form from this list and the server uses it to drop anything else.
 */
export type SettingValue = string | boolean | number

export type SettingField = {
  key: string
  kind: 'select' | 'bool' | 'text' | 'number'
  label: string
  hint?: string
  options?: [string, string][]
  /** Only offered when the post has this kind of media. */
  media?: 'video' | 'image' | 'any'
  max?: number
  placeholder?: string
}

export const PLATFORM_SETTINGS: Record<string, SettingField[]> = {
  instagram: [
    { key: 'shareToFeed', kind: 'bool', label: 'Also show the Reel in the feed', media: 'video' },
    { key: 'collaborators', kind: 'text', label: 'Collaborators', hint: 'Usernames separated by commas', max: 200, placeholder: 'user1, user2', media: 'any' },
    { key: 'userTags', kind: 'text', label: 'Tag people', hint: 'Usernames separated by commas', max: 200, placeholder: 'user1, user2', media: 'any' },
    { key: 'locationId', kind: 'text', label: 'Location ID', hint: 'The Instagram location id', max: 40, media: 'any' },
    { key: 'coverOffset', kind: 'number', label: 'Cover frame (milliseconds into the video)', media: 'video' },
  ],
  tiktok: [
    { key: 'privacy', kind: 'select', label: 'Who can watch', options: [['PUBLIC_TO_EVERYONE', 'Everyone'], ['MUTUAL_FOLLOW_FRIENDS', 'Friends'], ['FOLLOWER_OF_CREATOR', 'Followers'], ['SELF_ONLY', 'Only me']], media: 'any' },
    { key: 'disableComment', kind: 'bool', label: 'Turn off comments', media: 'any' },
    { key: 'disableDuet', kind: 'bool', label: 'Turn off Duet', media: 'video' },
    { key: 'disableStitch', kind: 'bool', label: 'Turn off Stitch', media: 'video' },
    { key: 'isAigc', kind: 'bool', label: 'Made with AI', media: 'video' },
    { key: 'brandOrganic', kind: 'bool', label: 'Promotes my own business', media: 'any' },
    { key: 'brandContent', kind: 'bool', label: 'Paid partnership with another brand', media: 'any' },
    { key: 'coverTimestamp', kind: 'number', label: 'Cover frame (milliseconds into the video)', media: 'video' },
  ],
  linkedin: [
    { key: 'visibility', kind: 'select', label: 'Who can see it', options: [['PUBLIC', 'Anyone'], ['CONNECTIONS', 'Connections only'], ['LOGGED_IN', 'LinkedIn members']], media: 'any' },
  ],
  youtube: [
    { key: 'ytTitle', kind: 'text', label: 'Video title', max: 100, hint: 'Leave empty to use the first line of the caption', media: 'video' },
    { key: 'ytTags', kind: 'text', label: 'Tags', hint: 'Separated by commas', max: 400, media: 'video' },
    { key: 'privacyStatus', kind: 'select', label: 'Visibility', options: [['public', 'Public'], ['unlisted', 'Unlisted'], ['private', 'Private']], media: 'video' },
    { key: 'madeForKids', kind: 'bool', label: 'Made for kids', media: 'video' },
  ],
}

/** Channels that accept a first comment of their own. */
export const FIRST_COMMENT_PLATFORMS = ['instagram', 'facebook', 'threads', 'bluesky', 'reddit', 'x', 'youtube', 'linkedin']

/** Keep only known keys with the right type and size. */
export function cleanSettings(network: string, raw: unknown): Record<string, SettingValue> {
  const out: Record<string, SettingValue> = {}
  if (!raw || typeof raw !== 'object') return out
  const defs = PLATFORM_SETTINGS[network] ?? []
  for (const f of defs) {
    const v = (raw as Record<string, unknown>)[f.key]
    if (v === undefined || v === null || v === '') continue
    if (f.kind === 'bool') { if (v === true) out[f.key] = true }
    else if (f.kind === 'number') { const n = Number(v); if (Number.isFinite(n) && n >= 0 && n < 3_600_000) out[f.key] = Math.round(n) }
    else if (f.kind === 'select') { if (typeof v === 'string' && f.options?.some(([o]) => o === v)) out[f.key] = v }
    else if (typeof v === 'string') { const s = v.trim().slice(0, f.max ?? 200); if (s) out[f.key] = s }
  }
  return out
}
