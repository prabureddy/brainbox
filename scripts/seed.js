import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import fs from 'fs';

const serviceAccount = JSON.parse(fs.readFileSync('./service-account.json', 'utf8'));

initializeApp({
  credential: cert(serviceAccount),
});

const db = getFirestore();

async function seed() {
  const users = [
    { githubUsername: 'prabureddy', role: 'admin' },
  ];

  for (const user of users) {
    const existing = await db.collection('users').where('githubUsername', '==', user.githubUsername).get();
    
    if (!existing.empty) {
      console.log(`User ${user.githubUsername} already exists, skipping...`);
      continue;
    }

    await db.collection('users').add({
      githubUsername: user.githubUsername,
      role: user.role,
      createdAt: FieldValue.serverTimestamp(),
    });
    
    console.log(`Added ${user.githubUsername} as ${user.role}`);
  }
  
  console.log('\n✅ Seed complete!');
}

seed().catch(console.error);
