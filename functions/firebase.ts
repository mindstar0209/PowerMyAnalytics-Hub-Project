import * as admin from 'firebase-admin';

admin.initializeApp({
  projectId: 'pma-auth-dev',
  databaseURL: 'https://pma-auth-dev.firebaseio.com'
});

const tasksBucket = admin.storage().bucket('tasks-data');

export { admin, tasksBucket };
