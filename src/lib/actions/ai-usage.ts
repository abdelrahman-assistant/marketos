'use server'

import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'

export async function logAiUsage(
  userId: string,
  workspaceId: string,
  generations: number,
  model: string,
) {
  try {
    const cookieStore = await cookies()
    const supabase = createClient(cookieStore)

    const { error } = await supabase.from('ai_usage_logs').insert({
      user_id: userId,
      workspace_id: workspaceId,
      generations,
      model,
    })

    if (error) console.error('logAiUsage error:', error)
  } catch (err) {
    console.error('logAiUsage exception:', err)
  }
}
