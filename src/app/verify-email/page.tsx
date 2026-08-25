'use client'

import Link from 'next/link'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { useI18n } from '@/components/I18nProvider'

export default function VerifyEmailPage() {
  const { t } = useI18n()
  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <Card className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-[var(--color-text-primary)]">
            {t('verify.title')}
          </h1>
          <p className="text-sm text-[var(--color-text-muted)] mt-2">
            {t('verify.body')}
          </p>
          <p className="text-xs text-[var(--color-text-muted)] mt-3">
            {t('verify.spam')}
          </p>
        </div>

        <Link href="/login" className="block">
          <Button className="w-full">{t('verify.goLogin')}</Button>
        </Link>
      </Card>
    </div>
  )
}
