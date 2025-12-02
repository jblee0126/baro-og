import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyDjvjF953O_QwEYT7Dsx4HoRA2ZcC1qqPk",
  authDomain: "baro-jb-real.firebaseapp.com",
  projectId: "baro-jb-real",
  storageBucket: "baro-jb-real.firebasestorage.app",
  messagingSenderId: "334148124528",
  appId: "1:334148124528:web:67bd3eee5fe1d8ee5699b5",
  measurementId: "G-F42E0VL61W"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firestore with specific database ID "barooooo"
export const db = getFirestore(app, "barooooo");

// Initialize Auth
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

// Initialize Storage
export const storage = getStorage(app);
