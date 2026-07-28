'use server'

import { requireUser } from '@/lib/actions/auth'

export interface Referral {
  id: string
  workspace_id: string
  referred_email: string | null
  signup_completed: boolean
  created_at: string
}

export async function createReferral(workspaceId: string, referredEmail?: string) {
  const { supabase } = await requireUser()

  const { error } = await supabase
    .from('referrals')
    .insert({
      workspace_id: workspaceId,
      referred_email: referredEmail || null,
    })

  if (error) throw new Error(error.message)
}

export async function getReferrals(workspaceId: string): Promise<Referral[]> {
  const { supabase } = await requireUser()

  const { data } = await supabase
    .from('referrals')
    .select('*')
    .eq('workspace_id', workspaceId)
    .order('created_at', { ascending: false })

  return data || []
}

export async function getReferralCount(workspaceId: string): Promise<number> {
  const { supabase } = await requireUser()

  const { count } = await supabase
    .from('referrals')
    .select('*', { count: 'exact', head: true })
    .eq('workspace_id', workspaceId)

  return count || 0
}
