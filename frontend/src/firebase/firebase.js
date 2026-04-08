import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from 'firebase/firestore';

// ✅ Load from environment variable
const firebaseConfig = {
  apiKey: "AIzaSyBj5gDQOZnXKMFuRB8agXiuPk1v74i1jGM",
  authDomain: "socialish-814a3.firebaseapp.com",
  projectId: "socialish-814a3",
  storageBucket: "socialish-814a3.firebasestorage.app",
  messagingSenderId: "311098300204",
  appId: "1:311098300204:web:183e7d91b911b7c9373e89"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
export const db = getFirestore(app);

export { auth, app };
