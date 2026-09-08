'use client'

import { usePathname } from 'next/navigation'

// Decides the page content width from the current route instead of request
// headers, so the layout is correct on first client-side navigation (App
// Router layouts are not re-rendered when only the page segment changes).
export function ContentWidth({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? ''

  // Planning editor: workspace-style, edge-to-edge, no wrapper padding.
  if (pathname.startsWith('/planning/')) {
    return <div className="w-full">{children}</div>
  }

  // Strategy editor: workspace-style, edge-to-edge, full-width.
  if (pathname.startsWith('/strategy/')) {
    return <div className="h-full w-full">{children}</div>
  }

  // Content Studio (new + detail): workspace-style, edge-to-edge.
  if (pathname.startsWith('/content/')) {
    return <div className="w-full">{children}</div>
  }

  // Content list: nearly full width, padded.
  if (pathname.startsWith('/content')) {
    return <div className="mx-auto w-[95%] px-4 py-6 sm:px-6 lg:px-8">{children}</div>
  }

  // Marketing Calendar: full-width, full-height canvas so the calendar grid
  // fills the viewport instead of being capped at the default content width.
  if (pathname.includes('/calendar')) {
    return <div className="mx-auto flex h-full w-full flex-col px-4 py-3 sm:px-5">{children}</div>
  }

  return <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">{children}</div>
}
