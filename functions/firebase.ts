import * as admin from 'firebase-admin';

admin.initializeApp({
  projectId: 'pma-auth-dev',
  databaseURL: 'https://pma-auth-dev.firebaseio.com'
});

export { admin };
