import { requireUser } from '@/lib/guards'
import { VerifyEmailBanner, VerifiedToast } from '@/components/VerifyEmailBanner'
import { FcmInitializer } from '@/components/FcmInitializer'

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
