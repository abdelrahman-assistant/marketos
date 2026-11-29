
import { prisma } from '@/lib/prisma'
import { verifyPassword, updatePassword, evictSessionCache } from '../auth-core'


import type { ApiCtx } from '../context'

import type { Handler } from '../rpc'
export async function updateAccountPersonalInfo(ctx: ApiCtx | null, input: {
  displayName: string
  avatarUrl?: string | null
}): Promise<{ success?: boolean; error?: string }> {
  const user = (ctx?.user ?? null)
  if (!user) return { error: 'Not authenticated' }

  const trimmed = input.displayName.trim()
  if (!trimmed) return { error: 'Full name is required.' }

  try {
    evictSessionCache(user.id)
    await prisma.user.update({
      where: { id: user.id },
      data: {
        displayName: trimmed,
        avatarUrl: input.avatarUrl ?? null,
      },
    })

    await prisma.profile.upsert({
      where: { userId: user.id },
      update: {
        displayName: trimmed,
        avatarUrl: input.avatarUrl ?? null,
      },
      create: {
        userId: user.id,
        displayName: trimmed,
        avatarUrl: input.avatarUrl ?? null,
      },
    })
    return { success: true }
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Failed to update personal info.' }
  }
}

export async function changeAccountPassword(ctx: ApiCtx | null, input: {
  currentPassword?: string
  newPassword: string
  confirmPassword: string
}): Promise<{ success?: boolean; error?: string }> {
  const user = (ctx?.user ?? null)
  if (!user) return { error: 'Not authenticated' }

  if (!input.newPassword || input.newPassword.length < 8) {
    return { error: 'New password must be at least 8 characters.' }
  }

  if (input.newPassword !== input.confirmPassword) {
    return { error: 'New passwords do not match.' }
  }

  const userRecord = await prisma.user.findUnique({
    where: { id: user.id },
    select: { passwordHash: true },
  })

  // If user has existing password, verify it
  if (userRecord?.passwordHash) {
    if (!input.currentPassword) {
      return { error: 'Current password is required.' }
    }
    const matches = await verifyPassword(input.currentPassword, userRecord.passwordHash)
    if (!matches) {
      return { error: 'Current password is incorrect.' }
    }
  }

  try {
    await updatePassword(user.id, input.newPassword)
    return { success: true }
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Failed to update password.' }
  }
}

export const settingsHandlers: Record<string, Handler> = {
  updateAccountPersonalInfo: updateAccountPersonalInfo as unknown as Handler,
  changeAccountPassword: changeAccountPassword as unknown as Handler,
}
