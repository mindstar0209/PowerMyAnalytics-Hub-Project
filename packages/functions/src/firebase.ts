import * as admin from 'firebase-admin';
import * as functions from 'firebase-functions';
import {ServerError} from './utils/errors/errors';
import fetch from 'node-fetch';

// Setup new log
if (process.env.NODE_ENV === 'production') {
  console.log = functions.logger.log;
  console.warn = functions.logger.warn;
  console.error = functions.logger.error;
  console.info = functions.logger.info;
  console.debug = functions.logger.debug;
}


// const projectId = process.env.GCLOUD_PROJECT;
const projectId = 'power-my-analytics';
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

export const tasksBucket = admin.storage().bucket(tasksBucketName);
export const assetsCacheBucket = admin.storage().bucket('power-my-analytics-cache');
export const defaultBucket = admin.storage().bucket();

export const functionsURL = process.env.NODE_ENV === 'production' ?
  `https://us-central1-${projectId}.cloudfunctions.net/` :
  `http://localhost:5000/${projectId}/us-central1/`;


export {admin};

export async function cacheImage(url: string, path: string) {
  try {
    const file = assetsCacheBucket.file(path);
    const res = await fetch(url);
    const buffer = await res.buffer();
    await file.save(buffer, {contentType: 'image/jpeg'});
    return `https://firebasestorage.googleapis.com/v0/b/power-my-analytics-cache/o/${path.replace(/\//g, '%2F')}?alt=media`;
  } catch (e) {
    console.log('Failed to cache image', url);
    console.error(e);
  }
  return url;
}
