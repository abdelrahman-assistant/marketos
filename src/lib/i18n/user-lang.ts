import { prisma } from '@/lib/prisma'
import type { Lang } from './dictionary'

function norm(v: string | null | undefined): Lang {
  return v === 'en' ? 'en' : 'ar'
}

/** The language a user picked in the app. Defaults to Arabic. Never throws. */
export async function getUserLang(userId: string): Promise<Lang> {
  try {
    const u = await prisma.user.findUnique({ where: { id: userId }, select: { language: true } })
    return norm(u?.language)
  } catch {
    return 'ar'
  }
}

export async function getUserLangByEmail(email: string): Promise<Lang> {
  try {
    const u = await prisma.user.findUnique({ where: { email: email.toLowerCase() }, select: { language: true } })
    return norm(u?.language)
  } catch {
    return 'ar'
  }
}
