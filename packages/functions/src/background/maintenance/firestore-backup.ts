import * as functions from 'firebase-functions';

const firestore = require('@google-cloud/firestore');

export async function backupFirestore() {
  console.log('Starting Firestore Backup');

  const client = new firestore.v1.FirestoreAdminClient();

  const projectId = process.env.FIREBASE_CONFIG ? JSON.parse(process.env.FIREBASE_CONFIG)['projectId'] : undefined;
  if (!projectId) {
    throw new Error('Firestore backup aborted. Unable to read projectId from environment.');
  }

  const storageBucket = `${projectId}-backups`;
  const folder = 'firestore';
  const fileName = new Date().toISOString();
  const bucketUrl = `gs://${storageBucket}/${folder}/${fileName}`;
  const databaseName = client.databasePath(projectId, '(default)');

  console.log('Exporting firestore database:', databaseName, bucketUrl);
  await client.exportDocuments({
    name: databaseName,
    outputUriPrefix: bucketUrl,
    collectionIds: [], // An empty list exports all collections.
  });
  console.log('Firebase export complete');
}

export const cronBackupFirestore = functions.pubsub.schedule('0 7 * * *').onRun(() => backupFirestore());
