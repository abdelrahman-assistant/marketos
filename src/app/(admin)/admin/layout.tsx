import { requireUser } from '@/lib/guards'
import { isAdminUser } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { Tx } from '@/components/Tx'
import { AdminSidebar } from '@/components/admin/AdminSidebar'

// Authenticated section: always render per-request (session + fresh data).
export const dynamic = 'force-dynamic'

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const user = await requireUser()
  if (!(await isAdminUser(user.id))) redirect('/workspace')

  return (
    <div className="flex min-h-screen flex-col bg-[var(--color-bg)] md:flex-row">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:start-4 focus:z-50 focus:rounded-[var(--radius-md)] focus:bg-[var(--color-surface)] focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-[var(--color-text-primary)] focus:shadow-[var(--shadow-md)] focus:ring-2 focus:ring-[var(--color-primary)] focus-visible:outline-none"
      >
        <Tx s="Skip to main content" />
      </a>
      <AdminSidebar />
      <main id="main-content" className="flex-1 min-w-0 overflow-x-hidden">
        {children}
      </main>
    </div>
  )
}
