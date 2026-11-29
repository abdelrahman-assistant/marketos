'use server'


import { rpc } from '@/lib/api-client'
import type * as H from '@/api/handlers/referrals'

import type { Referral } from '@/api/handlers/referrals'
export type { Referral } from '@/api/handlers/referrals'
type R<F> = F extends (...a: never[]) => Promise<infer T> ? T : never

export async function createReferral(referrerRef: string, _referredEmail?: string) {
  const result = await rpc<R<typeof H.createReferral>>('referrals', 'createReferral', referrerRef, _referredEmail)
  return result
}

export async function getReferrals(_workspaceId: string): Promise<Referral[]> {
  const result = await rpc<R<typeof H.getReferrals>>('referrals', 'getReferrals', _workspaceId)
  return result
}

export async function getReferralCount(_workspaceId: string): Promise<number> {
  const result = await rpc<R<typeof H.getReferralCount>>('referrals', 'getReferralCount', _workspaceId)
  return result
}

