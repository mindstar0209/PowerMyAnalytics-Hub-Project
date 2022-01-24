import * as admin from 'firebase-admin';
import * as functions from 'firebase-functions';
import {ServerError} from './utils/errors/errors';
import fetch from 'node-fetch';
import {Bucket} from '@google-cloud/storage';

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

if (admin.apps.length === 0) {
  admin.initializeApp({
    projectId,
    databaseURL: `https://${projectId}.firebaseio.com`,
    storageBucket: `${projectId}.appspot.com`
  });
}


const config = functions.config();
if (!('storage' in config)) { // TODO using this for local environment. weird...
  config.storage = {tasks_bucket: 'tasks-data-production'};
}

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

export const tasksBucket = admin.storage().bucket(tasksBucketName) as unknown as Bucket;
export const assetsCacheBucket = admin.storage().bucket('power-my-analytics-cache') as unknown as Bucket;
export const defaultBucket = admin.storage().bucket() as unknown as Bucket;

export const functionsURL = process.env.NODE_ENV === 'production' ?
  `https://us-central1-${projectId}.cloudfunctions.net/` :
  `http://127.0.0.1:5000/${projectId}/us-central1/`; // Changed from localhost to IP because of Google redirect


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
