import Link from 'next/link'
import { ArrowLeft, Construction } from 'lucide-react'
import { redirect } from 'next/navigation'
import { requireWorkspaceAccess } from '@/lib/actions/members'
import { workspaceModuleTitle } from '@/lib/workspace-modules'

interface PageProps {
  params: Promise<{ id: string; submodule: string }>
}

export default async function WorkspaceSubmoduleStubPage({ params }: PageProps) {
  const { id, submodule } = await params
  await requireWorkspaceAccess(id, 'viewer').catch(() => redirect('/workspace'))

  const title = workspaceModuleTitle(submodule)

  return (
    <div className="flex min-h-full items-center justify-center p-6">
      <div className="flex max-w-md flex-col items-center text-center">
        <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-[var(--radius-lg)] bg-[var(--color-surface-secondary)]">
          <Construction className="h-8 w-8 text-[var(--color-text-muted)]" />
        </div>
        <h1 className="mb-2 text-lg font-semibold text-[var(--color-text-primary)]">
          {title}
        </h1>
        <p className="mb-6 text-sm text-[var(--color-text-muted)]">
          This module is part of a later MVP phase and is not available yet.
        </p>
        <Link
          href={`/workspace/${id}/dashboard`}
          className="inline-flex items-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-primary)] px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </Link>
      </div>
    </div>
  )
}