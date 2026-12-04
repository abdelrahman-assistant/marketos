'use client'

import { useEffect, useState } from 'react'
import { timeAgo } from '@/lib/content-library'

/**
 * Relative timestamps ("14 min ago") depend on the current clock and on the page language,
 * neither of which the server can reproduce: the server has no `document` and its clock is
 * a different instant, so React saw one text on the server and another in the browser and
 * threw the page away on hydration. Render the label after mount instead.
 */
export function RelativeTime({ iso, className }: { iso: string | null | undefined; className?: string }) {
  const [label, setLabel] = useState('')

  useEffect(() => {
    // The label can only be computed in the browser: it needs the live clock and the page language.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (iso) setLabel(timeAgo(iso))
  }, [iso])

  return <span className={className}>{label}</span>
}
