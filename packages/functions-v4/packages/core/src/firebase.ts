import * as admin from 'firebase-admin';
import {FirebaseFirestore} from '@firebase/firestore-types';
import {FirebaseAuth} from '@firebase/auth-types';
import {FirebaseDatabase} from '@firebase/database-types';
import {Storage} from '@google-cloud/storage';
import {logConsoleMemory} from '@pma/shared/utils/inspect/memory';

logConsoleMemory();

if (process.env.JEST_WORKER_ID !== undefined) {
  const err = new Error();
  const stack = err.stack || '';
  if (!stack.includes('online-spec.ts')) {
    console.trace('SHOULD NOT RUN DURING OFFLINE TESTING');
    process.exit(1);
  }
}
if (
  process.env.JEST_WORKER_ID === undefined &&
  process.env.NO_CONSOLE === undefined &&
  process.env.FUNCTIONS_EMULATOR === undefined
) {
  require('firebase-functions/logger/compat'); // Override console.log with logger
}

const PROJECT_ID = 'power-my-analytics'; //process.env.GCLOUD_PROJECT;

const app = admin.initializeApp({
  projectId: PROJECT_ID,
  databaseURL: `https://${PROJECT_ID}.firebaseio.com`,
  storageBucket: `${PROJECT_ID}.appspot.com`,
});

const firestore = () => admin.firestore() as any as FirebaseFirestore;
const auth = () => admin.auth() as any as FirebaseAuth;
const storage = () => admin.storage() as any as Storage;
const database = () => admin.database() as any as FirebaseDatabase;

export {admin, app, firestore, auth, storage, database};
