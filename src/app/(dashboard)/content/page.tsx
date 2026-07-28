import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { ContentPage } from '@/components/ContentPage'

export default async function ContentPageWrapper() {
  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)

  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { data: workspaces } = await supabase
    .from('workspaces')
    .select('id')
    .eq('owner_id', user?.id)
    .is('deleted_at', null)
    .limit(1)

  const workspaceId = workspaces?.[0]?.id || null

  return <ContentPage workspaceId={workspaceId} userId={user?.id ?? null} />
}
