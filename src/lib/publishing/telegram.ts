import { prisma } from '@/lib/prisma'
import { PublishError } from './types'

/**
 * Telegram native provider (bot model).
 *
 * ONE platform bot (token in system_settings `social.telegram` { botToken },
 * env fallback TELEGRAM_BOT_TOKEN). A workspace connects a channel/group by
 * giving us its @username or t.me link; we verify the bot is an admin there
 * with post rights, then publish through the Bot API.
 */

export async function telegramCreds(): Promise<{ botToken: string } | null> {
  const row = await prisma.systemSetting.findUnique({ where: { key: 'social.telegram' } })
  const v = (row?.value ?? {}) as { botToken?: string }
  const botToken = String(v.botToken || process.env.TELEGRAM_BOT_TOKEN || '')
  return botToken ? { botToken } : null
}

const api = (token: string, method: string) => `https://api.telegram.org/bot${token}/${method}`

async function lfetch(url: string, init: RequestInit = {}, timeoutMs = 20000) {
  const ctl = new AbortController()
  const timer = setTimeout(() => ctl.abort(), timeoutMs)
  try {
    const res = await fetch(url, { ...init, signal: ctl.signal, redirect: 'error' })
    const body = (await res.json().catch(() => ({}))) as { ok?: boolean; result?: unknown; description?: string }
    return { res, body }
  } finally {
    clearTimeout(timer)
  }
}

/** Normalize a user-typed channel reference into a Bot API chat_id form. */
export function normalizeChatRef(input: string): string {
  const s = input.trim()
  if (/^-?\d+$/.test(s)) return s
  const m = s.match(/(?:https?:\/\/)?t\.me\/([A-Za-z0-9_]{5,})\/?$/i)
  if (m) return `@${m[1]}`
  if (/^@[A-Za-z0-9_]{5,}$/.test(s)) return s
  if (/^[A-Za-z0-9_]{5,}$/.test(s)) return `@${s}`
  return s
}

let cachedBotId: number | null = null
async function botId(token: string): Promise<number> {
  if (cachedBotId) return cachedBotId
  const { res, body } = await lfetch(api(token, 'getMe'))
  const me = (body.result ?? {}) as { id?: number; username?: string }
  if (!res.ok || !me.id) throw new Error('Telegram bot token is invalid')
  cachedBotId = me.id
  return me.id
}

/**
 * Verify the bot can post to the given channel/group and return its identity.
 */
export async function telegramVerifyChat(chatRef: string): Promise<{ chatId: string; title: string; username: string }> {
  const c = await telegramCreds()
  if (!c) throw new Error('Telegram is not set up by the platform owner yet')
  const chat_id = normalizeChatRef(chatRef)
  const chat = await lfetch(api(c.botToken, 'getChat'), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ chat_id }) })
  const info = (chat.body.result ?? {}) as { id?: number; title?: string; username?: string; type?: string }
  if (!chat.body.ok || info.id === undefined) throw new Error('Channel not found. Add the MarketOS bot to it as an admin first, then try again')
  const me = await botId(c.botToken)
  const member = await lfetch(api(c.botToken, 'getChatMember'), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ chat_id, user_id: me }) })
  const m = (member.body.result ?? {}) as { status?: string; can_post_messages?: boolean }
  const admin = m.status === 'administrator' || m.status === 'creator'
  const canPost = m.status === 'creator' || (admin && m.can_post_messages !== false)
  if (!admin || !canPost) throw new Error('The MarketOS bot is in this chat but cannot post. Make it an admin with post permission, then try again')
  return { chatId: String(info.id), title: String(info.title || info.username || chat_id), username: String(info.username || '') }
}

function classify(res: Response, body: { description?: string }, what: string): never {
  const d = String(body.description || '')
  if (res.status === 401) throw Object.assign(new PublishError('Telegram bot token changed - tell the platform owner'), { reconnect: true })
  if (res.status === 403) throw Object.assign(new PublishError('The MarketOS bot lost access to this chat (removed or demoted)'), { reconnect: true })
  if (res.status === 429 || res.status >= 500) throw new PublishError(`Telegram is busy, will retry (${what})`, true)
  throw new PublishError(`Telegram refused the ${what}${d ? `: ${d}` : ''}`)
}

export async function publishToTelegram(chatId: string, text: string, images: { bytes: Buffer; mime: string; name: string }[]): Promise<{ id: string }> {
  const c = await telegramCreds()
  if (!c) throw new PublishError('Telegram is not set up by the platform owner yet')
  const chat_id = /^\d+$/.test(chatId) || /^-\d+$/.test(chatId) ? Number(chatId) : chatId

  if (images.length === 0) {
    const { res, body } = await lfetch(api(c.botToken, 'sendMessage'), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ chat_id, text: text.slice(0, 4096) }) }, 30000)
    if (!res.ok || !body.ok) classify(res, body, 'message')
    const r = (body.result ?? {}) as { message_id?: number }
    return { id: String(r.message_id || '') }
  }

  const sendFile = async (method: string, field: string, img: { bytes: Buffer; mime: string; name: string }, extra: Record<string, unknown>) => {
    const form = new FormData()
    form.append('chat_id', String(chat_id))
    for (const [k, v] of Object.entries(extra)) form.append(k, String(v))
    form.append(field, new Blob([new Uint8Array(img.bytes)], { type: img.mime }), img.name)
    return lfetch(api(c.botToken, method), { method: 'POST', body: form }, 90000)
  }

  let firstId = ''
  if (images.length === 1) {
    const { res, body } = await sendFile('sendPhoto', 'photo', images[0], { caption: text.slice(0, 1024) })
    if (!res.ok || !body.ok) classify(res, body, 'photo')
    const r = (body.result ?? {}) as { message_id?: number }
    firstId = String(r.message_id || '')
    if (text.length > 1024) {
      const t = await lfetch(api(c.botToken, 'sendMessage'), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ chat_id, text: text.slice(0, 4096) }) }, 30000)
      if (!t.body.ok) classify(t.res, t.body, 'message')
    }
    return { id: firstId }
  }

  // 2-10 images: media group with attach:// uploads, caption on the first item
  const form = new FormData()
  form.append('chat_id', String(chat_id))
  const media = images.slice(0, 10).map((img, i) => ({
    type: 'photo',
    media: `attach://photo${i}`,
    ...(i === 0 && text ? { caption: text.slice(0, 1024) } : {}),
  }))
  form.append('media', JSON.stringify(media))
  images.slice(0, 10).forEach((img, i) => form.append(`photo${i}`, new Blob([new Uint8Array(img.bytes)], { type: img.mime }), img.name))
  const { res, body } = await lfetch(api(c.botToken, 'sendMediaGroup'), { method: 'POST', body: form }, 90000)
  if (!res.ok || !body.ok) classify(res, body, 'media group')
  const r = (body.result ?? []) as { message_id?: number }[]
  firstId = String(r[0]?.message_id || '')
  if (text.length > 1024) {
    const t = await lfetch(api(c.botToken, 'sendMessage'), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ chat_id, text: text.slice(0, 4096) }) }, 30000)
    if (!t.body.ok) classify(t.res, t.body, 'message')
  }
  return { id: firstId }
}
