import * as admin from 'firebase-admin';
import * as functions from 'firebase-functions';
import {ServerError} from './src/utils/errors/errors';

const serviceAccount = require('../../service-account.json');

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  projectId: 'pma-auth-dev',
  databaseURL: 'https://pma-auth-dev.firebaseio.com',
  storageBucket: 'pma-auth-dev.appspot.com'
});

const tasksBucket = admin.storage().bucket('tasks-data');
const defaultBucket = admin.storage().bucket();

const config = functions.config();
if (!config.functions || !config.functions.url) {
  // firebase -P default functions:config:set functions.url=https://us-central1-pma-auth-dev.cloudfunctions.net/
  throw new ServerError('functions.url must be defined in the firebase remote config');
}

const functionsURL = config.functions.url;


export {admin, tasksBucket, functionsURL, defaultBucket};

