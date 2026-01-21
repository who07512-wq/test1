// ================= FIREBASE CONFIG =================
// Import the functions you need from the SDKs you need
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  updateProfile
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

import {
  getFirestore,
  doc,
  setDoc,
  getDoc,
  collection,
  query,
  where,
  getDocs
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

// TODO: PASTE YOUR FIREBASE CONFIGURATION HERE
// Get this from: Firebase Console > Project settings > General > Your apps
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyDm5Awk99syUFRn8_WFQUemZqi6dYp8D1A",
  authDomain: "bca-pyq.firebaseapp.com",
  projectId: "bca-pyq",
  storageBucket: "bca-pyq.firebasestorage.app",
  messagingSenderId: "356220239973",
  appId: "1:356220239973:web:111c8f72a4888410f9c68c",
  measurementId: "G-MD3142NM1G"
};

// Initialize Firebase
let app;
let auth;
let db;

try {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
  console.log("🔥 Firebase & Firestore Initialized");
} catch (error) {
  console.error("Firebase Initialization Error:", error);
}

export {
  auth,
  db,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  doc,
  setDoc,
  getDoc,
  collection,
  query,
  where,
  getDocs,
  updateProfile
};
