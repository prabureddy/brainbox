import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore, collection, getDocs, addDoc, deleteDoc, doc, query, where, orderBy } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

// Initialize Firebase
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const db = getFirestore(app);
const auth = getAuth(app);

// User management functions
export async function getAllowedUsers() {
  const usersRef = collection(db, 'users');
  const q = query(usersRef, orderBy('createdAt', 'desc'));
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
}

export async function addAllowedUser(githubUsername: string, role: 'admin' | 'user') {
  const usersRef = collection(db, 'users');
  
  // Check if user already exists
  const q = query(usersRef, where('githubUsername', '==', githubUsername.toLowerCase()));
  const existing = await getDocs(q);
  
  if (!existing.empty) {
    throw new Error('User already exists');
  }
  
  const docRef = await addDoc(usersRef, {
    githubUsername: githubUsername.toLowerCase(),
    role,
    createdAt: new Date().toISOString(),
  });
  
  return docRef.id;
}

export async function removeAllowedUser(userId: string) {
  const userRef = doc(db, 'users', userId);
  await deleteDoc(userRef);
}

export async function isUserAllowed(githubUsername: string): Promise<{ allowed: boolean; role?: string }> {
  const usersRef = collection(db, 'users');
  const q = query(usersRef, where('githubUsername', '==', githubUsername.toLowerCase()));
  const snapshot = await getDocs(q);
  
  if (snapshot.empty) {
    return { allowed: false };
  }
  
  const userData = snapshot.docs[0].data();
  return { allowed: true, role: userData.role };
}

export { app, db, auth };
