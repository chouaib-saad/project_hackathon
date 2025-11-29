import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getDatabase, Database } from 'firebase/database';

// Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyAYZ8F5VjkK4DDr2n6HSry-hcbuvtTw0Lw",
  authDomain: "profilwhatsapp-b863e.firebaseapp.com",
  databaseURL: "https://profilwhatsapp-b863e-default-rtdb.firebaseio.com",
  projectId: "profilwhatsapp-b863e",
  storageBucket: "profilwhatsapp-b863e.firebasestorage.app",
  messagingSenderId: "694149177802",
  appId: "1:694149177802:web:c91873d2d44c4172eeef33",
  measurementId: "G-PV57QF1VHE"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const database: Database = getDatabase(app);

// Database path constants
export const DB_PATHS = {
  USERS: 'users',
  MESSAGES: 'messages',
  THREADS: 'threads',
  TYPING: 'typing',
  PRESENCE: 'presence',
};

export default app;
