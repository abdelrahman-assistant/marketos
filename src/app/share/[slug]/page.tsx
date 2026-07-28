import { notFound } from 'next/navigation'
import Link from 'next/link'
import { getShareLinkBySlug, getPublicContent } from '@/lib/actions/shared-links'
import { PublicCalendarClient } from './PublicCalendarClient'

interface Props {
  params: Promise<{ slug: string }>
}

export default async function PublicCalendarPage({ params }: Props) {
  const { slug } = await params
  const link = await getShareLinkBySlug(slug)

  if (!link) {
    notFound()
  }

  const now = new Date()
  const monthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString()
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 2, 1).toISOString()
  const initialContent = await getPublicContent(link.workspace_id, monthStart, monthEnd)

  return (
    <div className="min-h-screen bg-[var(--color-surface)]">
      <header className="border-b border-[var(--color-border)] bg-[var(--color-surface-secondary)]">
        <div className="mx-auto max-w-6xl px-4 py-4 sm:px-6">
          <h1 className="text-lg font-bold text-[var(--color-text-primary)]">
            {link.workspaces?.name || 'Content Calendar'}
          </h1>
          <p className="text-xs text-[var(--color-text-muted)]">
            Shared calendar &mdash; read-only view
          </p>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <PublicCalendarClient slug={slug} initialContent={initialContent} />
      </main>

      <footer className="border-t border-[var(--color-border)] py-6 text-center">
        <p className="text-xs text-[var(--color-text-muted)]">
          Powered by{' '}
          <Link
            href="/register"
            className="font-medium text-[var(--color-primary)] hover:underline"
          >
            MarketOS
          </Link>
          &nbsp;&mdash; Create your own marketing workspace
        </p>
      </footer>
    </div>
  )
}
