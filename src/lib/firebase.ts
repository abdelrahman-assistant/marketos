import { initializeApp, getApps } from 'firebase/app'

// Firebase web config is public-by-design, but keep it in env so it can be
// rotated without a code change. Fallbacks point at the MarketOS Firebase project.
export const FIREBASE_VAPID_KEY = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY || "BKVJpTHw6RirxH16lc20wCtqtNZR80_ykzTAhBbdWnnPVzO37HorysLpPQ8zsnzXb6BXJSOZeWTFwWlLSIfi5v0"
const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "AIzaSyBz8lRkwb2rZX6eJ0i35sv1N8K_i9ZNmHw",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "marketos-4a749.firebaseapp.com",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "marketos-4a749",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || "marketos-4a749.firebasestorage.app",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "294082564442",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || "1:294082564442:web:f2fe2bd3ede51229982363"
}

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0]

export { app }

export async function getMessagingInstance() {
  if (typeof window === 'undefined') return null
  const { getMessaging } = await import('firebase/messaging')
  return getMessaging(app)
}
