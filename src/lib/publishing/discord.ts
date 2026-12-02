import { prisma } from '@/lib/prisma'
import { PublishError } from './types'

/**
 * Discord native provider (bot model).
 *
 * ONE platform bot (token in system_settings `social.discord` { botToken },
 * env fallback DISCORD_BOT_TOKEN). A workspace connects a server channel by
 * pasting its link or channel ID; we verify the bot can see the channel and
 * has send permission, then publish through the REST API.
 */

export async function discordBotCreds(): Promise<{ botToken: string } | null> {
  const row = await prisma.systemSetting.findUnique({ where: { key: 'social.discord' } })
  const v = (row?.value ?? {}) as { botToken?: string }
  const botToken = String(v.botToken || process.env.DISCORD_BOT_TOKEN || '')
  return botToken ? { botToken } : null
}

const API = 'https://discord.com/api/v10'

async function dfetch(token: string, path: string, init: RequestInit = {}, timeoutMs = 20000) {
  const ctl = new AbortController()
  const timer = setTimeout(() => ctl.abort(), timeoutMs)
  try {
    const res = await fetch(`${API}${path}`, {
      ...init,
      signal: ctl.signal,
      redirect: 'error',
      headers: { authorization: `Bot ${token}`, ...(init.headers || {}) },
    })
    const body = (await res.json().catch(() => ({}))) as Record<string, unknown>
    return { res, body }
  } finally {
    clearTimeout(timer)
  }
}

/** Normalize a user-typed channel reference into a channel ID. */
export function normalizeDiscordChannelRef(input: string): string {
  const s = input.trim()
  const m = s.match(/(?:https?:\/\/)?(?:canary\.|ptb\.)?discord(?:app)?\.com\/channels\/(?:\d+|@me)\/(\d{17,20})/i)
  if (m) return m[1]
  if (/^\d{17,20}$/.test(s)) return s
  return s
}

let cachedBot: { id: string; username: string } | null = null
async function botMe(token: string): Promise<{ id: string; username: string }> {
  if (cachedBot) return cachedBot
  const { res, body } = await dfetch(token, '/users/@me')
  if (!res.ok || !body.id) throw new Error('Discord bot token is invalid')
  cachedBot = { id: String(body.id), username: String(body.username || '') }
  return cachedBot
}

const PERM_ADMINISTRATOR = BigInt(0x8)
const PERM_VIEW_CHANNEL = BigInt(0x400)
const PERM_SEND_MESSAGES = BigInt(0x800)

/**
 * Verify the bot can post to the given channel and return its identity.
 * Checks guild-level permissions (overrides are re-checked at publish time).
 */
export async function discordVerifyChannel(ref: string): Promise<{ channelId: string; guildId: string; name: string }> {
  const c = await discordBotCreds()
  if (!c) throw new Error('Discord is not set up by the platform owner yet')
  const channelId = normalizeDiscordChannelRef(ref)
  if (!/^\d{17,20}$/.test(channelId)) throw new Error('Send the channel link (right-click the channel, Copy Link) or its channel ID')
  const ch = await dfetch(c.botToken, `/channels/${channelId}`)
  const info = ch.body as { id?: string; guild_id?: string; name?: string; type?: number }
  if (ch.res.status === 401) throw new Error('Discord bot token is invalid - tell the platform owner')
  if (!ch.res.ok || !info.id) throw new Error('Channel not found. Invite the MarketOS bot to your server first, then try again')
  if (info.type !== 0 && info.type !== 5) throw new Error('Pick a regular text or announcement channel')
  const me = await botMe(c.botToken)
  const [mem, guild] = await Promise.all([
    dfetch(c.botToken, `/guilds/${info.guild_id}/members/${me.id}`),
    dfetch(c.botToken, `/guilds/${info.guild_id}`),
  ])
  const roles = (mem.body.roles ?? []) as string[]
  const guildRoles = ((guild.body.roles ?? []) as { id: string; permissions: string }[])
  let perms = BigInt(0)
  for (const r of guildRoles) {
    if (r.id === String(info.guild_id) || roles.includes(r.id)) {
      try { perms |= BigInt(r.permissions) } catch { /* ignore */ }
    }
  }
  const admin = (perms & PERM_ADMINISTRATOR) === PERM_ADMINISTRATOR
  const canSee = admin || (perms & PERM_VIEW_CHANNEL) === PERM_VIEW_CHANNEL
  const canSend = admin || (perms & PERM_SEND_MESSAGES) === PERM_SEND_MESSAGES
  if (!canSee || !canSend) throw new Error('The MarketOS bot is on this server but cannot post there. Give it View Channel + Send Messages, then try again')
  return { channelId: info.id, guildId: String(info.guild_id || ''), name: String(info.name || channelId) }
}

function classify(res: Response, body: Record<string, unknown>, what: string): never {
  const d = String(body.message || '')
  if (res.status === 401) throw Object.assign(new PublishError('Discord bot token changed - tell the platform owner'), { reconnect: true })
  if (res.status === 403) throw Object.assign(new PublishError('The MarketOS bot lost access to this channel (removed, demoted, or channel overrides block it)'), { reconnect: true })
  if (res.status === 429 || res.status >= 500) throw new PublishError(`Discord is busy, will retry (${what})`, true)
  throw new PublishError(`Discord refused the ${what}${d ? `: ${d}` : ''}`)
}

export async function publishToDiscordBot(channelId: string, text: string, images: { bytes: Buffer; mime: string; name: string }[]): Promise<{ id: string }> {
  const c = await discordBotCreds()
  if (!c) throw new PublishError('Discord is not set up by the platform owner yet')
  const content = text.slice(0, 2000)

  if (images.length === 0) {
    const { res, body } = await dfetch(c.botToken, `/channels/${channelId}/messages`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ content }),
    }, 30000)
    if (!res.ok) classify(res, body, 'message')
    return { id: String(body.id || '') }
  }

  const files = images.slice(0, 10)
  const form = new FormData()
  form.append('payload_json', JSON.stringify({
    content,
    attachments: files.map((img, i) => ({ id: i, filename: img.name })),
  }))
  files.forEach((img, i) => form.append(`files[${i}]`, new Blob([new Uint8Array(img.bytes)], { type: img.mime }), img.name))
  const { res, body } = await dfetch(c.botToken, `/channels/${channelId}/messages`, { method: 'POST', body: form }, 90000)
  if (!res.ok) classify(res, body, 'message')
  return { id: String(body.id || '') }
}
