'use server'

import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'
import { getCurrentUser, verifyPassword, updatePassword } from '@/lib/auth'

export async function joinPublishingWaitlist(email: string): Promise<{ success?: boolean; error?: string }> {
  try {
    const trimmed = (email || '').trim().toLowerCase()
    if (!trimmed || !trimmed.includes('@')) {
      return { error: 'Please provide a valid email address.' }
    }

    const user = await getCurrentUser().catch(() => null)

    try {
      // Create table if not exists and insert
      await prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS publishing_waitlist (
          id TEXT PRIMARY KEY,
          email TEXT NOT NULL,
          user_id TEXT,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );
      `)

      await prisma.$executeRawUnsafe(
        `INSERT INTO publishing_waitlist (id, email, user_id) VALUES ($1, $2, $3);`,
        crypto.randomUUID(),
        trimmed,
        user?.id ?? null,
      )
    } catch {
      // If table query fails for any reason, log to console
      console.log('[Waitlist] New signup for publishing:', trimmed, user?.id)
    }

    if (user) {
      const currentMeta = (user.metadata as Record<string, unknown>) || {}
      await prisma.user.update({
        where: { id: user.id },
        data: {
          metadata: {
            ...currentMeta,
            publishingWaitlist: true,
            publishingWaitlistEmail: trimmed,
            publishingWaitlistJoinedAt: new Date().toISOString(),
          },
        },
      }).catch(() => {})
    }

    return { success: true }
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Failed to join waitlist.' }
  }
}

export async function updateAccountPersonalInfo(input: {
  displayName: string
  avatarUrl?: string | null
}): Promise<{ success?: boolean; error?: string }> {
  const user = await getCurrentUser()
  if (!user) return { error: 'Not authenticated' }

  const trimmed = input.displayName.trim()
  if (!trimmed) return { error: 'Full name is required.' }

  try {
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

    revalidatePath('/settings')
    return { success: true }
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Failed to update personal info.' }
  }
}

export async function changeAccountPassword(input: {
  currentPassword?: string
  newPassword: string
  confirmPassword: string
}): Promise<{ success?: boolean; error?: string }> {
  const user = await getCurrentUser()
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
