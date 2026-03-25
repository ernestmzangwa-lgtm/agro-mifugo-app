import { useEffect } from 'react';
import { getToken, onMessage } from 'firebase/messaging';
import { messaging, db, auth } from '../firebase';
import { doc, updateDoc } from 'firebase/firestore';
import { toast } from 'sonner';

const VAPID_KEY = import.meta.env.VITE_FIREBASE_VAPID_KEY;

export const useNotifications = () => {
  useEffect(() => {
    const requestPermission = async () => {
      if (!auth.currentUser) return;

      try {
        const permission = await Notification.requestPermission();
        if (permission === 'granted') {
          if (!VAPID_KEY) {
            console.warn('VITE_FIREBASE_VAPID_KEY not found. Skipping token registration.');
            return;
          }

          const token = await getToken(messaging, {
            vapidKey: VAPID_KEY,
          });

          if (token) {
            console.log('FCM Token:', token);
            // Store token in user profile
            const userRef = doc(db, 'users', auth.currentUser.uid);
            await updateDoc(userRef, {
              fcmToken: token,
            });
          } else {
            console.log('No registration token available. Request permission to generate one.');
          }
        } else {
          console.log('Unable to get permission to notify.');
        }
      } catch (error) {
        console.error('Error requesting notification permission:', error);
      }
    };

    if (auth.currentUser) {
      requestPermission();
    }

    const unsubscribe = onMessage(messaging, (payload) => {
      console.log('Message received in foreground: ', payload);
      if (payload.notification) {
        toast.info(payload.notification.title, {
          description: payload.notification.body,
          action: {
            label: 'View',
            onClick: () => {
              if (payload.data?.url) {
                window.location.href = payload.data.url;
              }
            },
          },
        });
      }
    });

    return () => unsubscribe();
  }, [auth.currentUser]);
};
