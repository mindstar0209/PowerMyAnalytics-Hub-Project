import * as functions from 'firebase-functions';
const {GoogleAuth} = require('google-auth-library');

export async function backupFirestore() {
  /**
   * For the backup to work, make sure the following is done:
   *
   * - Set permission: https://console.cloud.google.com/iam-admin/iam
   *    `Datastore -> Cloud Datastore Import Export Admin`
   *    on the service account IAM role
   * - Set permission: https://console.cloud.google.com/storage/browser
   *    `Firebase Admin and Storage Admin`
   *    on the service account
   */
  console.log('Starting Firestore Backup');

  const projectId = process.env.FIREBASE_CONFIG ? JSON.parse(process.env.FIREBASE_CONFIG)['projectId'] : undefined;
  if(!projectId){
    throw new Error('Firestore backup aborted. Unable to read projectId from environment.');
  }

  const auth = new GoogleAuth({
    scopes: [
      'https://www.googleapis.com/auth/datastore',
      'https://www.googleapis.com/auth/cloud-platform',
    ],
  });
  const client = await auth.getClient();

  const storageBucket = `${projectId}-backups`;
  const folder = 'firestore';
  const fileName = new Date().toISOString();
  const bucketUrl = `gs://${storageBucket}/${folder}/${fileName}`;
  const firestoreUrl = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/${projectId}:exportDocuments`;

  console.log('Exporting firestore database:', firestoreUrl, bucketUrl);
  await client.request({
    url: firestoreUrl,
    method: 'POST',
    data: {outputUriPrefix: bucketUrl},
  });
  console.log('Firebase export complete');
}

export const cronBackupFirestore = functions.pubsub.schedule('0 7 * * *').onRun(() => backupFirestore());
