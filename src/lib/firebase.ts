import { initializeApp, getApps } from 'firebase/app'

const firebaseConfig = {
  apiKey: "AIzaSyB_iGofl6_nNdSFcjFgR2rWvxDqkPwkLG4",
  authDomain: "business-7c5c4.firebaseapp.com",
  projectId: "business-7c5c4",
  storageBucket: "business-7c5c4.firebasestorage.app",
  messagingSenderId: "48603673777",
  appId: "1:48603673777:web:c07637ad7a25eb33bf5e90"
}

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0]

export { app }

export async function getMessagingInstance() {
  if (typeof window === 'undefined') return null
  const { getMessaging } = await import('firebase/messaging')
  return getMessaging(app)
}
