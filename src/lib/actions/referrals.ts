'use server'

import { prisma } from '@/lib/prisma'
import { getUserByEmail } from '@/lib/auth'
import { requireUser } from '@/lib/actions/auth'
import crypto from 'crypto'

export interface Referral {
  id: string
  workspace_id: string
  referred_email: string | null
  signup_completed: boolean
  created_at: string
}

export async function createReferral(referrerRef: string, _referredEmail?: string) {
  const { user } = await requireUser()
  const referredUserId = user.id

  let referredById: string | null = null
  if (referrerRef) {
    const byEmail = await getUserByEmail(referrerRef)
    if (byEmail) {
      referredById = byEmail.id
    } else {
      const byCode = await prisma.referral.findFirst({
        where: { code: referrerRef },
        select: { userId: true },
      })
      if (byCode) referredById = byCode.userId
    }
  }

  await prisma.referral.create({
    data: {
      userId: referredUserId,
      code: crypto.randomUUID(),
      referredBy: referredById,
      status: 'pending',
    },
  })
}

export async function getReferrals(_workspaceId: string): Promise<Referral[]> {
  // The new Referral model is user-scoped (referral codes), not workspace-scoped,
  // so a workspace listing cannot be mapped directly. Returns empty.
  return []
}

export async function getReferralCount(_workspaceId: string): Promise<number> {
  return 0
}
