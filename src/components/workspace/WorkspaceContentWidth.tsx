'use client'

import { usePathname } from 'next/navigation'

/**
 * Reproduces the width/padding contract that the old `(dashboard)`
 * ContentWidth wrapper supplied to the module pages, now scoped to
 * /workspace/[id]/* inside the workspace shell:
 *
 * - content list                       -> 95% width, padded
 * - content studio (new + detail)      -> edge-to-edge, no wrapper padding
 * - planning document editor           -> edge-to-edge, no wrapper padding
 * - calendar                           -> full-width, full-height canvas
 * - everything else                    -> centered max-w-6xl with padding
 *
 * The workspace shell owns the page gutter; modules never compute viewport
 * width themselves.
 */
export function WorkspaceContentWidth({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? ''

  const rest = pathname.replace(/^\/workspace\/[^/]+\//, '')

  if (rest === 'dashboard' || rest.startsWith('dashboard/')) {
    return <div className="w-full">{children}</div>
  }

  if (rest === 'content') {
    return <div className="mx-auto w-[95%] px-4 py-6 sm:px-6 lg:px-8">{children}</div>
  }

  if (rest.startsWith('content/')) {
    return <div className="w-full">{children}</div>
  }

  if (rest.startsWith('planning/')) {
    return <div className="w-full">{children}</div>
  }

  if (rest.startsWith('strategy/')) {
    return <div className="h-full w-full">{children}</div>
  }

  if (rest === 'calendar') {
    return <div className="mx-auto flex h-full w-full flex-col px-4 py-3 sm:px-5">{children}</div>
  }

  return <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">{children}</div>
}