import { initializeApp, getApps } from 'firebase/app'

// Firebase web config is public-by-design, but keep it in env so it can be
// rotated without a code change. Fallbacks keep existing deployments working.
const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY ?? "AIzaSyB_iGofl6_nNdSFcjFgR2rWvxDqkPwkLG4",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ?? "business-7c5c4.firebaseapp.com",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "business-7c5c4",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ?? "business-7c5c4.firebasestorage.app",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? "48603673777",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID ?? "1:48603673777:web:c07637ad7a25eb33bf5e90"
}

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0]

export { app }

export async function getMessagingInstance() {
  if (typeof window === 'undefined') return null
  const { getMessaging } = await import('firebase/messaging')
  return getMessaging(app)
}
