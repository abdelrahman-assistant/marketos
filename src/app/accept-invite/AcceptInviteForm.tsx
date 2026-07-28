'use client'

import { useCallback, useState } from 'react'
import { useRouter } from 'next/navigation'
import { CheckCircle } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { acceptInvite } from '@/lib/actions/members'

interface AcceptInviteFormProps {
  token: string
}

export function AcceptInviteForm({ token }: AcceptInviteFormProps) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleAccept = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const result = await acceptInvite(token)
      router.push('/')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to accept invite')
    } finally {
      setLoading(false)
    }
  }, [token, router])

  return (
    <div className="space-y-4">
      {error && (
        <div className="p-3 rounded-[var(--radius-md)] bg-[var(--color-danger)]/10 text-sm text-[var(--color-danger)]">
          {error}
        </div>
      )}
      <Button
        onClick={handleAccept}
        loading={loading}
        className="w-full"
      >
        <CheckCircle className="h-4 w-4" />
        Accept invitation
      </Button>
    </div>
  )
}
