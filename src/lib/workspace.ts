import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'

export async function getUserWorkspaceId(): Promise<string | null> {
  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return null

  const { data: owned } = await supabase
    .from('workspaces')
    .select('id')
    .eq('owner_id', user.id)
    .is('deleted_at', null)
    .limit(1)

  if (owned?.[0]?.id) return owned[0].id

  const { data: memberWorkspaces } = await supabase
    .from('workspace_members')
    .select('workspace_id')
    .eq('user_id', user.id)
    .not('accepted_at', 'is', null)
    .limit(1)

  return memberWorkspaces?.[0]?.workspace_id || null
}
