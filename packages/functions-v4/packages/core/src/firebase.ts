import * as admin from 'firebase-admin';
import * as functions from 'firebase-functions';
import {overrideConsoleWithLogger} from './firebase-utils/logger/logger';
import {Bucket} from '@google-cloud/storage';
import {FirebaseFirestore} from '@firebase/firestore-types';
import {FirebaseAuth} from '@firebase/auth-types';
import {FirebaseDatabase} from '@firebase/database-types';
import {FirebaseStorage} from '@firebase/storage-types';

const PROJECT_ID = 'power-my-analytics';

export let functionsURL = `http://localhost:5000/${PROJECT_ID}/us-central1/`;

if (process.env.NODE_ENV === 'production') {
  functionsURL = `https://us-central1-${PROJECT_ID}.cloudfunctions.net/`;
}
overrideConsoleWithLogger();

const appOptions: any = {
  projectId: PROJECT_ID,
  databaseURL: `https://${PROJECT_ID}.firebaseio.com`,
  storageBucket: `${PROJECT_ID}.appspot.com`,
};

// process.env.GOOGLE_APPLICATION_CREDENTIALS = '/Users/amitmoryossef/Documents/Certificates/power-my-analytics-firebase-adminsdk-58yef-366209c092.json';
if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
  const serviceAccount = require(process.env.GOOGLE_APPLICATION_CREDENTIALS as string);
  appOptions.credential = admin.credential.cert(serviceAccount);
}

admin.initializeApp(appOptions);

export const defaultBucket = admin.storage().bucket() as unknown as Bucket;

const firestore = () => admin.firestore() as any as FirebaseFirestore;
const auth = () => admin.auth() as any as FirebaseAuth;
const storage = () => admin.storage() as any as FirebaseStorage;
const database = () => admin.database() as any as FirebaseDatabase;

export {admin, firestore, auth, storage, database, functions};
