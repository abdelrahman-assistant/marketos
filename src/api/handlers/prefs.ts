import { prisma } from '@/lib/prisma'
import type { ApiCtx } from '../context'
import type { Handler } from '../rpc'

/** Remember the language the signed-in user picked (used for emails and push notifications). */
export async function setLanguage(ctx: ApiCtx | null, lang: string) {
  const user = ctx?.user ?? null
  if (!user) return { ok: false }
  const value = lang === 'en' ? 'en' : 'ar'
  await prisma.user.update({ where: { id: user.id }, data: { language: value } })
  return { ok: true }
}

export const prefsHandlers: Record<string, Handler> = {
  setLanguage: setLanguage as unknown as Handler,
}
