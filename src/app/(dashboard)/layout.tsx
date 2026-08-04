import { DashboardShell } from '@/components/DashboardShell'
import { requireUser } from '@/lib/supabase/guards'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  await requireUser()
  return <DashboardShell>{children}</DashboardShell>
}
