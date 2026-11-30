import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { requireUser } from '@/lib/guards'
import { getServerLang, makeServerT } from '@/lib/i18n/server'
import { AgencyTabs } from '@/components/workspace/AgencyTabs'

// Authenticated section: always render per-request (session + fresh data).
export const dynamic = 'force-dynamic'

export default async function SettingsLayout({
  children,
}: {
  children: React.ReactNode
}) {
  await requireUser()
  const t = makeServerT(await getServerLang())

  return (
    <div className="min-h-screen bg-[var(--color-page)]">
      <header className="sticky top-0 z-40 border-b border-[var(--color-border)] bg-[var(--color-surface)]">
        <div className="mx-auto flex h-14 w-full max-w-[860px] px-4 sm:px-6 items-center">
          <Link
            href="/workspace"
            className="inline-flex items-center gap-2 text-sm font-medium text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-text-primary)]"
          >
            <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
            <span>{t('Back to Workspaces')}</span>
          </Link>
        </div>
        <AgencyTabs maxWidth="max-w-[860px]" />
      </header>
      <main className="w-full max-w-[860px] mx-auto px-4 py-8 sm:px-6">
        {children}
      </main>
    </div>
  )
}
