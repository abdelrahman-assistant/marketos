'use client'

import { useCallback, useEffect, useState, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { CheckCircle, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { acceptInvite, getInviteContext, type InviteContext } from '@/lib/actions/members'
import { createClient } from '@/lib/supabase/client'

type GateState =
  | { status: 'loading' }
  | { status: 'invalid'; message: string }
  | { status: 'needs-auth'; loginUrl: string }
  | { status: 'ready'; context: InviteContext }
  | { status: 'error'; message: string }
  | { status: 'accepted' }

function AcceptInviteGate({ token }: { token: string | null }) {
  const [state, setState] = useState<GateState>({ status: 'loading' })
  const [accepting, setAccepting] = useState(false)

  useEffect(() => {
    let cancelled = false

    async function resolve() {
      const supabase = createClient()
      try {
        await supabase.auth.getSession()
      } catch {
        // fall through; login URL will handle it
      }

      const {
        data: { session },
      } = await supabase.auth.getSession()

      if (!session) {
        if (token) {
          setState({ status: 'needs-auth', loginUrl: `/login?redirect=${encodeURIComponent(`/accept-invite?token=${token}`)}` })
        } else {
          setState({ status: 'invalid', message: 'This invitation link is invalid or has expired. Sign in first, then open the link from the email again.' })
        }
        return
      }

      try {
        const context = await getInviteContext(token)
        if (!cancelled) {
          if (context) setState({ status: 'ready', context })
          else setState({ status: 'invalid', message: 'Invite not found, already accepted, or sent to a different account.' })
        }
      } catch (err) {
        if (!cancelled) setState({ status: 'error', message: err instanceof Error ? err.message : 'Failed to load invitation' })
      }
    }

    resolve()
    return () => {
      cancelled = true
    }
  }, [token])

  const handleAccept = useCallback(async () => {
    setAccepting(true)
    try {
      await acceptInvite(token)
      setState({ status: 'accepted' })
    } catch (err) {
      setState({ status: 'error', message: err instanceof Error ? err.message : 'Failed to accept invite' })
      setAccepting(false)
    }
  }, [token])

  if (state.status === 'accepted') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center max-w-md mx-auto px-4">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--color-success)]/10">
            <CheckCircle className="h-7 w-7 text-[var(--color-success)]" />
          </div>
          <h1 className="text-xl font-bold mb-2">You&apos;re in!</h1>
          <p className="text-sm text-[var(--color-text-muted)] mb-6">Welcome to your new workspace.</p>
          <Link href="/workspace" className="inline-flex items-center rounded-[var(--radius-md)] bg-[var(--color-primary)] px-5 py-2.5 text-sm font-medium text-white hover:opacity-90">
            Go to your workspace
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="w-full max-w-md mx-auto px-4">
        {state.status === 'loading' && (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <Loader2 className="h-8 w-8 animate-spin text-[var(--color-primary)]" />
            <p className="mt-3 text-sm text-[var(--color-text-muted)]">Checking your invitation…</p>
          </div>
        )}

        {state.status === 'needs-auth' && (
          <div className="text-center">
            <h1 className="text-xl font-bold mb-2">Sign in to accept</h1>
            <p className="text-sm text-[var(--color-text-muted)] mb-4">You need an account to join this workspace.</p>
            <div className="flex flex-col gap-2">
              <Link href={state.loginUrl} className="inline-flex items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] px-5 py-2.5 text-sm font-medium text-white hover:opacity-90">
                Sign in
              </Link>
              <Link href={`/register?redirect=${encodeURIComponent(`/accept-invite?token=${token ?? ''}`)}`} className="text-sm text-[var(--color-primary)] hover:underline">
                Create an account instead
              </Link>
            </div>
          </div>
        )}

        {(state.status === 'invalid' || state.status === 'error') && (
          <div className="text-center">
            <h1 className="text-xl font-bold mb-2">Cannot accept invite</h1>
            <p className="text-sm text-[var(--color-text-muted)] mb-4">{state.message}</p>
            <Link href="/" className="text-sm text-[var(--color-primary)] hover:underline">Go home</Link>
          </div>
        )}

        {state.status === 'ready' && (
          <div className="text-center mb-8">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--color-primary)] text-white text-lg font-bold">M</div>
            <h1 className="text-xl font-bold">Join {state.context.workspaceName}</h1>
            <p className="text-sm text-[var(--color-text-muted)] mt-1">
              You&apos;ve been invited as a <span className="capitalize font-medium text-[var(--color-text-primary)]">{state.context.role}</span>
            </p>
            <Button onClick={handleAccept} loading={accepting} className="mt-6 w-full">
              <CheckCircle className="h-4 w-4" />
              Accept invitation
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}

function AcceptInviteRoute() {
  const searchParams = useSearchParams()
  const token = searchParams.get('token')
  return <AcceptInviteGate token={token} />
}

export default function AcceptInvitePage() {
  return (
    <Suspense>
      <AcceptInviteRoute />
    </Suspense>
  )
}