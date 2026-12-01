'use server'

import { revalidatePath } from 'next/cache'
import { rpc } from '@/lib/api-client'
import { safe, type ActionResult } from '@/lib/action-result'
import type * as H from '@/api/handlers/settings'

type R<F> = F extends (...a: never[]) => Promise<infer T> ? T : never

export async function updateAccountPersonalInfo(input: {
  displayName: string
  avatarUrl?: string | null
}): Promise<ActionResult<R<typeof H.updateAccountPersonalInfo>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.updateAccountPersonalInfo>>('settings', 'updateAccountPersonalInfo', input)
    revalidatePath('/settings')
    return result
  })
}

export async function changeAccountPassword(input: {
  currentPassword?: string
  newPassword: string
  confirmPassword: string
}): Promise<ActionResult<R<typeof H.changeAccountPassword>>> {
  return safe(() => rpc<R<typeof H.changeAccountPassword>>('settings', 'changeAccountPassword', input))
}

