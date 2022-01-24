import * as admin from 'firebase-admin';
import * as functions from 'firebase-functions';
import {overrideConsoleWithLogger} from './firebase-utils/logger/logger';
import {Bucket} from '@google-cloud/storage';

const PROJECT_ID = 'power-my-analytics';

export let functionsURL = `http://localhost:5000/${PROJECT_ID}/us-central1/`;

if (process.env.NODE_ENV === 'production') {
  functionsURL = `https://us-central1-${PROJECT_ID}.cloudfunctions.net/`;
  overrideConsoleWithLogger();
}

if (admin.apps.length === 0) {
  admin.initializeApp({
    projectId: PROJECT_ID,
    databaseURL: `https://${PROJECT_ID}.firebaseio.com`,
    storageBucket: `${PROJECT_ID}.appspot.com`
  });
  console.log('THIS SHOULDN\'T RUN DURING TESTING');
}


export const defaultBucket = admin.storage().bucket() as unknown as Bucket;

export {admin, functions};

// TODO move to tasker packages
const TASKS_BUCKET_NAME = 'tasks-data-production';
export const tasksBucket = admin.storage().bucket(TASKS_BUCKET_NAME) as unknown as Bucket;

