'use client'

import { useEffect } from 'react'

/** Registers the PWA service worker (installability + static caching + FCM push). */
export function ServiceWorkerRegistrar() {
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return
    navigator.serviceWorker.register('/sw.js').catch(() => {})
  }, [])
  return null
}
