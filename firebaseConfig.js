import { initializeApp } from 'firebase/app';
import { getDatabase } from 'firebase/database';
import { getAuth } from 'firebase/auth';

const firebaseConfig = {
  apiKey: "AIzaSyATeJydWxnWzh8tSBMWaKst6grppU2W72c",
  authDomain: "mbofung-salon-app.firebaseapp.com",
  databaseURL: "https://mbofung-salon-app-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "mbofung-salon-app",
  storageBucket: "mbofung-salon-app.firebasestorage.app",
  messagingSenderId: "178744389661",
  appId: "1:178744389661:web:9f88099d1d05c4471596f4"
};

const app = initializeApp(firebaseConfig);

// Initialize Realtime Database
export const database = getDatabase(app);

// Initialize Authentication
export const auth = getAuth(app);

// Export the app
export default app;