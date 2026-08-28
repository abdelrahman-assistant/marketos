'use client'
import { useEffect } from 'react'
import { getMessagingInstance } from '@/lib/firebase'

export function useFCM() {
  useEffect(() => {
    async function init() {
      try {
        const messaging = await getMessagingInstance()
        if (!messaging) return

        const permission = await Notification.requestPermission()
        if (permission !== 'granted') return

        const { getToken, onMessage } = await import('firebase/messaging')
        const token = await getToken(messaging, {
          vapidKey: "BFSggqnG-rimD80EsrlwuROEDmcqlA_U8Y_hU6p88ImquelaQ6-87iqe9EZK0JMqQaanY2afgJ7x3DMIw6lkSsQ"
        })

        if (!token) return

        await fetch('/api/fcm', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token }),
        })

        onMessage(messaging, (payload) => {
          console.log('Foreground message:', payload)
          // handle foreground notification here
        })
      } catch (err) {
        console.error('FCM init error:', err)
      }
    }
    init()
  }, [])
}
