import * as admin from 'firebase-admin';

const serviceAccount = require('../../service-account.json');

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  projectId: 'pma-auth-dev',
  databaseURL: 'https://pma-auth-dev.firebaseio.com'
});

const tasksBucket = admin.storage().bucket('tasks-data');

export { admin, tasksBucket };
