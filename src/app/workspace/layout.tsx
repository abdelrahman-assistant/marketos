import { requireUser } from '@/lib/supabase/guards'

export default async function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode
}) {
  await requireUser()
  return <>{children}</>
}