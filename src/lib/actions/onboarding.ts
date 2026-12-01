'use server'

import { rpc } from '@/lib/api-client'
import { safe, type ActionResult } from '@/lib/action-result'
import type { OnboardingState } from '@/api/handlers/onboarding'

export type { OnboardingState }

export async function getOnboarding(): Promise<ActionResult<OnboardingState>> {
  return safe(() => rpc<OnboardingState>('onboarding', 'getOnboarding'))
}
export async function dismissOnboarding(): Promise<ActionResult<null>> {
  return safe(async () => { await rpc('onboarding', 'dismissOnboarding'); return null })
}
