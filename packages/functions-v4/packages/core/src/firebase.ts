import * as admin from 'firebase-admin';
import {Bucket} from '@google-cloud/storage';
import {FirebaseFirestore} from '@firebase/firestore-types';
import {FirebaseAuth} from '@firebase/auth-types';
import {FirebaseDatabase} from '@firebase/database-types';
import {FirebaseStorage} from '@firebase/storage-types';
// import 'firebase-functions/lib/logger/compat'; // Override console.log with logger

if (process.env.JEST_WORKER_ID !== undefined) {
  console.trace('SHOULD NOT RUN DURING TESTING');
  process.exit(1);
}

const PROJECT_ID = process.env.GCLOUD_PROJECT;

console.log(JSON.stringify(process.env, null, 2));

console.trace('SHOULD RUN IN V4');

admin.initializeApp({
  projectId: PROJECT_ID,
  databaseURL: `https://${PROJECT_ID}.firebaseio.com`,
  storageBucket: `${PROJECT_ID}.appspot.com`,
});

export const defaultBucket = admin.storage().bucket() as unknown as Bucket;

const firestore = () => admin.firestore() as any as FirebaseFirestore;
const auth = () => admin.auth() as any as FirebaseAuth;
const storage = () => admin.storage() as any as FirebaseStorage;
const database = () => admin.database() as any as FirebaseDatabase;

export {admin, firestore, auth, storage, database};
