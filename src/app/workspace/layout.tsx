import { requireUser } from '@/lib/guards'
import { VerifyEmailBanner, VerifiedToast } from '@/components/VerifyEmailBanner'
import { FcmInitializer } from '@/components/FcmInitializer'
import { ImpersonationBanner } from '@/components/ImpersonationBanner'
import { cookies } from 'next/headers'

// Authenticated section: always render per-request (session + fresh data).
export const dynamic = 'force-dynamic'

export default async function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const user = await requireUser()
  const impersonating = !!(await cookies()).get('impersonator_token')?.value
  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      {impersonating && <ImpersonationBanner />}
      <VerifyEmailBanner emailVerified={user.emailVerified} />
      <VerifiedToast />
      <FcmInitializer />
      <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
    </div>
  )
}
