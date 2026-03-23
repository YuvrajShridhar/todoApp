import { initializeApp } from 'firebase/app'
import { getFirestore } from 'firebase/firestore'
import { getStorage } from 'firebase/storage'

const firebaseConfig = {
  apiKey: "AIzaSyCnVW7g3N1aATs5eXPyhJiBWe-ReMJX63E",
  authDomain: "personal-todo-f50ec.firebaseapp.com",
  projectId: "personal-todo-f50ec",
  storageBucket: "personal-todo-f50ec.firebasestorage.app",
  messagingSenderId: "542704001672",
  appId: "1:542704001672:web:599fac6a34ed9e2920f53d",
  measurementId: "G-VGWR88SZ47"
}

const app = initializeApp(firebaseConfig)
export const db = getFirestore(app)
export const storage = getStorage(app)
