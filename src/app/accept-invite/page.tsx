import { redirect } from 'next/navigation'
import Link from 'next/link'
import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { AcceptInviteForm } from './AcceptInviteForm'

export default async function AcceptInvitePage(props: { searchParams: Promise<Record<string, string>> }) {
  const searchParams = await props.searchParams
  const token = searchParams.token

  if (!token) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-xl font-bold mb-2">Invalid invite link</h1>
          <p className="text-sm text-[var(--color-text-muted)] mb-4">This invite link is missing the invitation token.</p>
          <Link href="/login" className="text-sm text-[var(--color-primary)] hover:underline">Go to login</Link>
        </div>
      </div>
    )
  }

  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect(`/login?redirect=/accept-invite?token=${token}`)
  }

  const { data: invite } = await supabase
    .from('workspace_members')
    .select('*, workspaces!inner(name)')
    .eq('invite_token', token)
    .maybeSingle()

  if (!invite) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-xl font-bold mb-2">Invite not found</h1>
          <p className="text-sm text-[var(--color-text-muted)] mb-4">This invite link is invalid or has expired.</p>
          <Link href="/" className="text-sm text-[var(--color-primary)] hover:underline">Go home</Link>
        </div>
      </div>
    )
  }

  if (invite.accepted_at) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-xl font-bold mb-2">Already accepted</h1>
          <p className="text-sm text-[var(--color-text-muted)] mb-4">You have already joined this workspace.</p>
          <Link href="/" className="text-sm text-[var(--color-primary)] hover:underline">Go to dashboard</Link>
        </div>
      </div>
    )
  }

  if (invite.email && invite.email !== user.email) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-xl font-bold mb-2">Email mismatch</h1>
          <p className="text-sm text-[var(--color-text-muted)] mb-4">
            This invite was sent to {invite.email}, but you are logged in as {user.email}.
          </p>
          <Link href="/login" className="text-sm text-[var(--color-primary)] hover:underline">Switch account</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="w-full max-w-md mx-auto px-4">
        <div className="text-center mb-8">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--color-primary)] text-white text-lg font-bold mx-auto mb-4">M</div>
          <h1 className="text-xl font-bold">Join {invite.workspaces?.name || 'a workspace'}</h1>
          <p className="text-sm text-[var(--color-text-muted)] mt-1">
            You&apos;ve been invited as a <span className="capitalize font-medium text-[var(--color-text-primary)]">{invite.role}</span>
          </p>
        </div>
        <AcceptInviteForm token={token} />
      </div>
    </div>
  )
}
