'use client'

import { useState } from 'react'

/**
 * Renders an image with a graceful fallback when the source is missing,
 * invalid, or fails to load. Never shows a broken-image icon.
 */
export function SafeImage({
  src,
  alt,
  className,
  fallback,
}: {
  src?: string | null
  alt: string
  className: string
  fallback?: React.ReactNode
}) {
  const [failed, setFailed] = useState(false)

  if (!src || failed) {
    return <>{fallback ?? null}</>
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} className={className} onError={() => setFailed(true)} />
  )
}
