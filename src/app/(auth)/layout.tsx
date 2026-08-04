import { redirectIfAuthenticated } from '@/lib/supabase/guards'

export default async function AuthLayout({
  children,
}: {
  children: React.ReactNode
}) {
  await redirectIfAuthenticated()
  return <>{children}</>
}
