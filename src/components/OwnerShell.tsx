'use server'

import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { OwnerSidebar } from './OwnerSidebar'

export async function OwnerShell({ children }: { children: React.ReactNode }) {
  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)

  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  let isAdmin = false
  try {
    const { data } = await supabase.rpc('is_platform_admin')
    isAdmin = data ?? false
  } catch {}
  if (!isAdmin) redirect('/')

  return (
    <div className="min-h-screen">
      <OwnerSidebar />
      <main className="lg:pl-64 pt-14 lg:pt-0 min-h-screen">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </div>
      </main>
    </div>
  )
}
