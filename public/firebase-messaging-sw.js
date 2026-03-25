importScripts('https://www.gstatic.com/firebasejs/10.11.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.11.0/firebase-messaging-compat.js');

// This will be replaced by the actual config at build time if needed,
// but for now we can fetch it or hardcode it.
// Since we can't easily fetch it in the SW without a network request,
// we'll use the values from firebase-applet-config.json.

firebase.initializeApp({
  projectId: "gen-lang-client-0428365569",
  appId: "1:109165292215:web:8a4b3e4f6bc0d7493f3b32",
  apiKey: "AIzaSyAIpI19x-1EIt_E2MgjOhH176syT8SkOro",
  messagingSenderId: "109165292215",
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  console.log('[firebase-messaging-sw.js] Received background message ', payload);
  const notificationTitle = payload.notification.title;
  const notificationOptions = {
    body: payload.notification.body,
    icon: '/favicon.ico',
    data: payload.data,
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});
