'use server'


import { rpc } from '@/lib/api-client'
import type * as H from '@/api/handlers/resend-verification'

type R<F> = F extends (...a: never[]) => Promise<infer T> ? T : never

export async function resendVerificationEmail() {
  const result = await rpc<R<typeof H.resendVerificationEmail>>('resend-verification', 'resendVerificationEmail')
  return result
}

