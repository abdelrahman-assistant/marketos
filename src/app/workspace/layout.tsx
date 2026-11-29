import { requireUser } from '@/lib/guards'
import { VerifyEmailBanner, VerifiedToast } from '@/components/VerifyEmailBanner'
import { FcmInitializer } from '@/components/FcmInitializer'

// Authenticated section: always render per-request (session + fresh data).
export const dynamic = 'force-dynamic'

export default async function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const user = await requireUser()
  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <VerifyEmailBanner emailVerified={user.emailVerified} />
      <VerifiedToast />
      <FcmInitializer />
      <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
    </div>
  )
}
