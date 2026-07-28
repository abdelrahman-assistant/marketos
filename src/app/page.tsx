import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { getWorkspaces } from '@/lib/actions/workspace'

export default async function HomePage() {
  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const workspaces = await getWorkspaces()

  if (workspaces.length === 0) {
    redirect('/workspace/create')
  }

  redirect('/content')
}
