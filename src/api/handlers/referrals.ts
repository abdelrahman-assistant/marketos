
import { prisma } from '@/lib/prisma'
import { getUserByEmail } from '../auth-core'
import crypto from 'crypto'

export interface Referral {
  id: string
  workspace_id: string
  referred_email: string | null
  signup_completed: boolean
  created_at: string
}


import type { ApiCtx } from '../context'
import { requireUserCtx } from '../guards'
import type { Handler } from '../rpc'
export async function createReferral(ctx: ApiCtx | null, referrerRef: string, _referredEmail?: string) {
  const { user } = requireUserCtx(ctx)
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

export const referralsHandlers: Record<string, Handler> = {
  createReferral: createReferral as unknown as Handler,
  getReferrals: ((_ctx: ApiCtx | null, ...a: unknown[]) => ((getReferrals) as unknown as (...x: unknown[]) => Promise<unknown>)(...a)) as Handler,
  getReferralCount: ((_ctx: ApiCtx | null, ...a: unknown[]) => ((getReferralCount) as unknown as (...x: unknown[]) => Promise<unknown>)(...a)) as Handler,
}
