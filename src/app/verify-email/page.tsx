import Link from 'next/link'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'

export default function VerifyEmailPage() {
  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <Card className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-[var(--color-text-primary)]">
            Verify your email
          </h1>
          <p className="text-sm text-[var(--color-text-muted)] mt-2">
            We sent a confirmation link to your inbox. Click it to activate your account,
            then sign in.
          </p>
          <p className="text-xs text-[var(--color-text-muted)] mt-3">
            Didn&apos;t receive it? Check your spam folder.
          </p>
        </div>

        <Link href="/login" className="block">
          <Button className="w-full">Go to login</Button>
        </Link>
      </Card>
    </div>
  )
}