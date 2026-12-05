'use client'

import { useEffect, useState } from 'react'

/**
 * A clock time the visitor sees in their own zone. The server renders in the server's zone
 * (UTC), so the same instant came out as a different string in the browser and React threw
 * the page away on hydration. Render nothing until mount instead.
 */
export function LocalTime({ iso, lang, className }: { iso: string | null | undefined; lang: string; className?: string }) {
  const [label, setLabel] = useState('')

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (iso) setLabel(new Date(iso).toLocaleTimeString(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en', { hour: '2-digit', minute: '2-digit' }))
  }, [iso, lang])

  return <span className={className}>{label}</span>
}
