

import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getDatabase } from "firebase/database";
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: "AIzaSyAQRaCjuSZvtZLcmd4CKLvbDAPwKmzmta0",
  authDomain: "anomalydetectionsystem-dd1b7.firebaseapp.com",
  databaseURL: "https://anomalydetectionsystem-dd1b7-default-rtdb.asia-southeast1.firebasedatabase.app/",
  projectId: "anomalydetectionsystem-dd1b7",
  storageBucket: "anomalydetectionsystem-dd1b7.appspot.com", // ✅ Corrected domain
  messagingSenderId: "203650774292",
  appId: "1:203650774292:web:04bab4bc179738ea50fe01"
};

// ✅ Prevent multiple app initialization
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

export const auth = getAuth(app);
export const db = getDatabase(app);
export const storage = getStorage(app);
