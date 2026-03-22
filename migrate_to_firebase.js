const admin = require('firebase-admin');
const fs = require('fs');
const path = require('path');

// --- USER: Download your service account key from Firebase Console ---
// Settings > Project Settings > Service accounts > Generate new private key
// Save it as 'serviceAccountKey.json' in this folder before running this script.

const serviceAccount = require('./serviceAccountKey.json');
const databaseURL = "https://[YOUR_PROJECT_ID]-default-rtdb.firebaseio.com"; // Change this!

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  databaseURL: databaseURL
});

const db = admin.database();
const localData = JSON.parse(fs.readFileSync(path.join(__dirname, 'database.json'), 'utf8'));

async function migrate() {
    console.log('Migrating data...');
    try {
        await db.ref('our_agit_db').set(localData);
        console.log('Migration successful! 🚀');
        process.exit(0);
    } catch (e) {
        console.error('Migration failed:', e);
        process.exit(1);
    }
}

migrate();
