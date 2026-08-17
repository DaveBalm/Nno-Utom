importScripts('https://www.gstatic.com/firebasejs/8.10.0/firebase-app.js');
importScripts('https://www.gstatic.com/firebasejs/8.10.0/firebase-messaging.js');

// Because this is a Service Worker and not handled by Vite bundle, 
// we must hardcode the config or fetch it. Since these are public identifiers, hardcoding is standard.
firebase.initializeApp({
  apiKey: "YOUR_FIREBASE_API_KEY",
  authDomain: "scholarai-ib9p9.firebaseapp.com",
  projectId: "scholarai-ib9p9",
  storageBucket: "scholarai-ib9p9.appspot.com",
  messagingSenderId: "454560507102",
  appId: "1:454560507102:web:c8f4fbec89bf1b5bfe4e4f"
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  console.log('[firebase-messaging-sw.js] Received background message ', payload);
  
  const notificationTitle = payload.notification.title;
  const notificationOptions = {
    body: payload.notification.body,
    icon: '/pwa-192x192.png'
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});
