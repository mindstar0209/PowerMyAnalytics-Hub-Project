import * as admin from 'firebase-admin';
import * as functions from 'firebase-functions';
import {ServerError} from './src/utils/errors/errors';


const projectId = process.env.GCLOUD_PROJECT;
if (!projectId) {
  throw new Error('Must set GCLOUD_PROJECT');
}

export enum Environment {production, staging}

export const environment: Environment = projectId === 'power-my-analytics' ? Environment.production : Environment.staging;

console.debug('Current Project:', projectId);

admin.initializeApp({
  projectId,
  databaseURL: `https://${projectId}.firebaseio.com`,
  storageBucket: `${projectId}.appspot.com`
});

const config = functions.config();
if (!('storage' in config)) { // TODO using this for local environment. weird...
  config.storage = {tasks_bucket: 'tasks-data-production'};
}

console.log('Config', config);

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

const tasksBucketName = getConfigParameter('storage.tasks_bucket');
console.debug('Tasks Bucket Name:', tasksBucketName);


const tasksBucket = admin.storage().bucket(tasksBucketName);
const defaultBucket = admin.storage().bucket();

const functionsURL = process.env.FIREBASE_CONFIG ?
  `https://us-central1-${projectId}.cloudfunctions.net/` :
  `http://localhost:5000/${projectId}/us-central1/`;


export {admin, tasksBucket, functionsURL, defaultBucket};

