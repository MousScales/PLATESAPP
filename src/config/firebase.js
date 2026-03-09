import { initializeApp } from 'firebase/app';
import { initializeAuth, getReactNativePersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { getAnalytics } from 'firebase/analytics';
import { getFunctions, connectFunctionsEmulator } from 'firebase/functions';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Your Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyCZyrmFJGFkceHlzn1KwmeZxe7UHkWWGkU",
  authDomain: "plates-6dc08.firebaseapp.com",
  projectId: "plates-6dc08",
  storageBucket: "plates-6dc08.firebasestorage.app",
  messagingSenderId: "143977509747",
  appId: "1:143977509747:web:33ee81b7a0326146718b06",
  measurementId: "G-SC7FM2MMBD"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase Auth with AsyncStorage persistence
export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage)
});

export const db = getFirestore(app);
export const storage = getStorage(app);
export const analytics = getAnalytics(app);
export const functions = getFunctions(app);

// Connect to emulator in development (optional)
// if (__DEV__) {
//   connectFunctionsEmulator(functions, 'localhost', 5001);
// }

export default app;