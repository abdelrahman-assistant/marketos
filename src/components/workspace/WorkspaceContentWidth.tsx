'use client'

import { usePathname } from 'next/navigation'

/**
 * Reproduces the width/padding contract that the old `(dashboard)`
 * ContentWidth wrapper supplied to the module pages, now scoped to
 * /workspace/[id]/* inside the workspace shell:
 *
 * - content (list, new, studio)     -> 95% width, padded (module uses -mx-* to
 *                                       negate this padding edge-to-edge)
 * - planning document editor        -> edge-to-edge, no wrapper padding
 * - everything else                  -> centered max-w-6xl with padding
 *
 * The workspace shell owns the page gutter; modules never compute viewport
 * width themselves.
 */
export function WorkspaceContentWidth({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? ''

  const rest = pathname.replace(/^\/workspace\/[^/]+\//, '')

  if (rest.startsWith('content')) {
    return <div className="mx-auto w-[95%] px-4 py-6 sm:px-6 lg:px-8">{children}</div>
  }

  if (rest.startsWith('planning/')) {
    return <div className="w-full">{children}</div>
  }

  return <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">{children}</div>
}