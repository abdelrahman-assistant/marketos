'use client'
import { useEffect } from 'react'
import { getMessagingInstance } from '@/lib/firebase'

export function useFCM() {
  useEffect(() => {
    async function init() {
      try {
        const messaging = await getMessagingInstance()
        if (!messaging) return

        const { isSupported, getToken, onMessage } = await import('firebase/messaging')

        const supported = await isSupported()
        if (!supported) {
          console.log('[FCM] not supported in this browser')
          return
        }

        console.log('[FCM] permission:', Notification.permission)
        const permission = await Notification.requestPermission()
        if (permission !== 'granted') {
          console.log('[FCM] permission denied or dismissed')
          return
        }

        // Reuse the root PWA service worker (sw.js imports firebase-messaging-sw.js)
        // so a single registration controls the scope.
        const swReg = await navigator.serviceWorker.getRegistration('/')
        const token = await getToken(messaging, {
          vapidKey: process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY,
          ...(swReg ? { serviceWorkerRegistration: swReg } : {}),
        })

        console.log('[FCM] token received:', !!token)
        if (!token) return

        await fetch('/api/fcm', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token }),
        })

        onMessage(messaging, (payload) => {
          console.log('Foreground message:', payload)
          // Show notification manually when app is in foreground
          if (payload.notification) {
            new Notification(payload.notification.title || 'MarketOS', {
              body: payload.notification.body,
              icon: '/icons/icon-192x192.png',
            })
          }
        })
      } catch (err) {
        console.error('[FCM] error:', err)
      }
    }
    init()
  }, [])
}
