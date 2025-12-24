import { initializeApp, getApps } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
    apiKey: "AIzaSyAoYQD8u3HK5ZZLRv5jsEbMrMSQ1SZlk10",
    authDomain: "atldrivers29beta-1864260-adbdf.firebaseapp.com",
    projectId: "atldrivers29beta-1864260-adbdf",
    storageBucket: "atldrivers29beta-1864260-adbdf.firebasestorage.app",
    messagingSenderId: "679459843728",
    appId: "1:679459843728:web:2c457e762599370b00f215"
  };

const app = !getApps().length ? initializeApp(firebaseConfig) : getApps()[0];

export const db = getFirestore(app);
