import { initializeApp, getApps, cert } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';

const firebaseConfig = {
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  clientEmail: process.env.FIREBASE_ADMIN_CLIENT_EMAIL,
  privateKey: process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, '\n'),
};

// Initialize Firebase Admin only once
let db: ReturnType<typeof getFirestore>;

function getDb() {
  if (!db) {
    const apps = getApps();
    if (apps.length === 0) {
      initializeApp({
        projectId: firebaseConfig.projectId,
        credential: cert({
          projectId: firebaseConfig.projectId,
          clientEmail: firebaseConfig.clientEmail,
          privateKey: firebaseConfig.privateKey,
        }),
      });
    }
    db = getFirestore();
  }
  return db;
}

export async function getAllowedUsers() {
  const db = getDb();
  const snapshot = await db.collection('users').orderBy('createdAt', 'desc').get();
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
}

export async function addAllowedUser(githubUsername: string, role: 'admin' | 'user') {
  const db = getDb();
  
  // Check if user already exists
  const existing = await db.collection('users').where('githubUsername', '==', githubUsername.toLowerCase()).get();
  
  if (!existing.empty) {
    throw new Error('User already exists');
  }
  
  const docRef = await db.collection('users').add({
    githubUsername: githubUsername.toLowerCase(),
    role,
    createdAt: FieldValue.serverTimestamp(),
  });
  
  return docRef.id;
}

export async function removeAllowedUser(userId: string) {
  const db = getDb();
  await db.collection('users').doc(userId).delete();
}

export async function isUserAllowed(githubUsername: string): Promise<{ allowed: boolean; role?: string }> {
  const db = getDb();
  const snapshot = await db.collection('users').where('githubUsername', '==', githubUsername.toLowerCase()).get();
  
  if (snapshot.empty) {
    return { allowed: false };
  }
  
  const userData = snapshot.docs[0].data();
  return { allowed: true, role: userData.role };
}
