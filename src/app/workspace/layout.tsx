import { requireUser } from '@/lib/guards'
import { VerifyEmailBanner, VerifiedToast } from '@/components/VerifyEmailBanner'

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
      {children}
    </>
  )
}
