importScripts('https://www.gstatic.com/firebasejs/12.18.0/firebase-app-compat.js')
importScripts('https://www.gstatic.com/firebasejs/12.18.0/firebase-messaging-compat.js')

firebase.initializeApp({
  apiKey: "AIzaSyB_iGofl6_nNdSFcjFgR2rWvxDqkPwkLG4",
  authDomain: "business-7c5c4.firebaseapp.com",
  projectId: "business-7c5c4",
  storageBucket: "business-7c5c4.firebasestorage.app",
  messagingSenderId: "48603673777",
  appId: "1:48603673777:web:c07637ad7a25eb33bf5e90"
})

const messaging = firebase.messaging()

messaging.onBackgroundMessage((payload) => {
  const { title, body } = payload.notification
  self.registration.showNotification(title, {
    body,
    icon: '/icons/icon-192x192.png'
  })
})
