import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { Sidebar } from '@/components/Sidebar'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)

  const {
    data: { user },
  } = await supabase.auth.getUser()

  let workspaceName = 'MarketOS'
  if (user) {
    const { data: workspaces } = await supabase
      .from('workspaces')
      .select('name')
      .eq('owner_id', user.id)
      .is('deleted_at', null)
      .limit(1)

    if (workspaces && workspaces.length > 0) {
      workspaceName = workspaces[0].name
    }
  }

  return (
    <div className="min-h-screen">
      <Sidebar workspaceName={workspaceName} />
      <main className="lg:pl-64 pt-14 lg:pt-0 min-h-screen">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </div>
      </main>
    </div>
  )
}
