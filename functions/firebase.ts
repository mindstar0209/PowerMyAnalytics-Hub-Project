import * as admin from 'firebase-admin';
import * as functions from 'firebase-functions';
import {ServerError} from './src/utils/errors/errors';


const config = functions.config();

function getConfigParameter(path: string): string {
  let obj = config;
  for (const subPath of path.split('.')) {
    if (!obj[subPath]) {
      // firebase -P default functions:config:set storage.tasks_bucket=tasks-data
      // firebase -P production functions:config:set storage.tasks_bucket=tasks-data-production
      throw new ServerError(`${path} must be defined in the firebase remote config`);
    }
    obj = obj[subPath];
  }

  return String(obj);
}

const projectId = process.env.GCLOUD_PROJECT;
if (!projectId) {
  throw new Error('Must set GCLOUD_PROJECT');
}

admin.initializeApp({
  projectId,
  databaseURL: `https://${projectId}.firebaseio.com`,
  storageBucket: `${projectId}.appspot.com`
});

const tasksBucket = admin.storage().bucket(getConfigParameter('storage.tasks_bucket'));
const defaultBucket = admin.storage().bucket();

// const functionsURL = `http://localhost:5000/pma-auth-dev/us-central1/`;
const functionsURL = `https://us-central1-${projectId}.cloudfunctions.net/`;


export {admin, tasksBucket, functionsURL, defaultBucket};

