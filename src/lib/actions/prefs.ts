'use server'

import { rpc } from '@/lib/api-client'

export async function setUserLanguage(lang: 'ar' | 'en'): Promise<boolean> {
  try {
    const r = await rpc<{ ok: boolean }>('prefs', 'setLanguage', lang)
    return !!r?.ok
  } catch {
    // signed out or offline: the cookie still drives the UI
    return false
  }
}
