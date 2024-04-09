import * as admin from 'firebase-admin';
import {FirebaseFirestore} from '@firebase/firestore-types';
import {FirebaseAuth} from '@firebase/auth-types';
import {FirebaseDatabase} from '@firebase/database-types';
import {Storage} from '@google-cloud/storage';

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
  process.env.FUNCTIONS_EMULATOR === undefined &&
  process.env.npm_lifecycle_event === undefined
) {
  require('firebase-functions/logger/compat'); // Override console.log with logger
}

const PROJECT_ID = 'power-my-analytics'; //process.env.GCLOUD_PROJECT;

const app = admin.initializeApp({
  projectId: PROJECT_ID,
  databaseURL: `https://${PROJECT_ID}.firebaseio.com`,
  storageBucket: `${PROJECT_ID}.appspot.com`,
});

const SchedulerRTDBInstance = `${PROJECT_ID}-scheduler`;
const schedulerApp = admin.initializeApp({
  projectId: PROJECT_ID,
  databaseURL: `https://${SchedulerRTDBInstance}.firebaseio.com`,
}, SchedulerRTDBInstance);

const apps = {
  [PROJECT_ID]: app,
  [SchedulerRTDBInstance]: schedulerApp,
};

const firestore = () => admin.firestore() as any as FirebaseFirestore;
const auth = () => admin.auth() as any as FirebaseAuth;
const storage = () => admin.storage() as any as Storage;
const database = (appName?: 'scheduler') => {
  let app: admin.app.App | undefined = undefined;
  if (appName) {
    app = apps[`${PROJECT_ID}-${appName}`];
  }
  return admin.database(app) as any as FirebaseDatabase;
};

export {admin, app, firestore, auth, storage, database};
