'use client'
import { useCallback, useEffect, useState } from 'react'
import { getMessagingInstance, FIREBASE_VAPID_KEY } from '@/lib/firebase'

const LS_KEY = 'marketos-push'

async function fetchToken(): Promise<string | null> {
  const messaging = await getMessagingInstance()
  if (!messaging) return null
  const { getToken } = await import('firebase/messaging')
  // Reuse the root PWA service worker (sw.js imports firebase-messaging-sw.js).
  const swReg = (await navigator.serviceWorker.getRegistration('/')) || (await navigator.serviceWorker.register('/sw.js'))
  await navigator.serviceWorker.ready
  return (await getToken(messaging, { vapidKey: FIREBASE_VAPID_KEY, serviceWorkerRegistration: swReg })) || null
}

async function sendToServer(token: string, remove = false) {
  await fetch('/api/fcm', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token, ...(remove ? { remove: true } : {}) }),
  })
}

async function pushSupported() {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator) || !('Notification' in window)) return false
  const { isSupported } = await import('firebase/messaging')
  return isSupported().catch(() => false)
}

/**
 * Push opt-in state for the settings card. Nothing prompts on page load: the
 * browser permission dialog only opens when the user taps Enable.
 */
export function usePushSetup() {
  const [supported, setSupported] = useState<boolean | null>(null)
  const [permission, setPermission] = useState<NotificationPermission>('default')
  const [enabled, setEnabled] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let alive = true
    pushSupported().then((ok) => {
      if (!alive) return
      setSupported(ok)
      if (ok) {
        setPermission(Notification.permission)
        setEnabled(Notification.permission === 'granted' && localStorage.getItem(LS_KEY) !== 'off')
      }
    })
    return () => { alive = false }
  }, [])

  const enable = useCallback(async (): Promise<'ok' | 'denied' | 'error'> => {
    setBusy(true)
    try {
      const p = await Notification.requestPermission()
      setPermission(p)
      if (p !== 'granted') return 'denied'
      const token = await fetchToken()
      if (!token) return 'error'
      await sendToServer(token)
      localStorage.removeItem(LS_KEY)
      setEnabled(true)
      return 'ok'
    } catch (err) {
      console.error('[FCM] enable failed:', err)
      return 'error'
    } finally {
      setBusy(false)
    }
  }, [])

  const disable = useCallback(async () => {
    setBusy(true)
    try {
      const messaging = await getMessagingInstance()
      if (messaging) {
        const { getToken, deleteToken } = await import('firebase/messaging')
        const swReg = await navigator.serviceWorker.getRegistration('/')
        const token = await getToken(messaging, { vapidKey: FIREBASE_VAPID_KEY, ...(swReg ? { serviceWorkerRegistration: swReg } : {}) }).catch(() => null)
        if (token) await sendToServer(token, true)
        await deleteToken(messaging).catch(() => {})
      }
      localStorage.setItem(LS_KEY, 'off')
      setEnabled(false)
    } finally {
      setBusy(false)
    }
  }, [])

  return { supported, permission, enabled, busy, enable, disable }
}

/** Silent token refresh for users who already allowed notifications. Never prompts. */
export function useFCM() {
  useEffect(() => {
    let off = false
    async function init() {
      try {
        if (!(await pushSupported())) return
        if (Notification.permission !== 'granted' || localStorage.getItem(LS_KEY) === 'off') return
        const token = await fetchToken()
        if (!token || off) return
        await sendToServer(token)
        const messaging = await getMessagingInstance()
        if (!messaging) return
        const { onMessage } = await import('firebase/messaging')
        onMessage(messaging, (payload) => {
          // In the foreground the browser shows nothing by itself; show it ourselves.
          if (payload.notification && document.visibilityState !== 'visible') {
            new Notification(payload.notification.title || 'MarketOS', { body: payload.notification.body, icon: '/icons/icon-192x192.png' })
          }
        })
      } catch (err) {
        console.error('[FCM] error:', err)
      }
    }
    init()
    return () => { off = true }
  }, [])
}
