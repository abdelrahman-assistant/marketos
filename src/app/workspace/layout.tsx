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
    <>
      <VerifyEmailBanner emailVerified={user.emailVerified} />
      <VerifiedToast />
      <FcmInitializer />
      {children}
    </>
  )
}
