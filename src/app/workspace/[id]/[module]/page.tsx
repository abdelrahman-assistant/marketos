import Link from 'next/link'
import { ArrowLeft, Construction } from 'lucide-react'
import { requireWorkspaceAccess } from '@/lib/actions/members'
import { workspaceModuleTitle } from '@/lib/workspace-modules'
import { getServerLang, makeServerT } from '@/lib/i18n/server'


/**
 * Fallback for modules that are intentionally deferred to later phases:
 * - Reports → Phase 09
 * Every other module under /workspace/[id]/ has a real implemented route
 * that takes precedence over this catch-all.
 */
const DEFERRED_MODULES = new Set(['reports'])

interface PageProps {
  params: Promise<{ id: string; module: string }>
}

export default async function WorkspaceModuleStubPage({ params }: PageProps) {
  const t = makeServerT(await getServerLang())
  const { id, module } = await params

  if (!DEFERRED_MODULES.has(module)) {
    return null
  }

  await requireWorkspaceAccess(id, 'viewer')

  const title = workspaceModuleTitle(module)

  return (
    <div className="flex min-h-full items-center justify-center p-6">
      <div className="flex max-w-md flex-col items-center text-center">
        <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-[var(--radius-lg)] bg-[var(--color-surface-secondary)]">
          <Construction className="h-8 w-8 text-[var(--color-text-muted)]" />
        </div>
        <h1 className="mb-2 text-lg font-semibold text-[var(--color-text-primary)]">{title}</h1>
        <p className="mb-6 text-sm text-[var(--color-text-muted)]">
          {t('This module is planned for a later phase and is not available yet.')}
        </p>
        <Link
          href={`/workspace/${id}/dashboard`}
          className="inline-flex items-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-primary)] px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90"
        >
          <ArrowLeft className="h-4 w-4" />
          {t('Back to Dashboard')}
        </Link>
      </div>
    </div>
  )
}