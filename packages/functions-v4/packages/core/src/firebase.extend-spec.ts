import {initializeTestEnvironment} from '@firebase/rules-unit-testing';
import {RulesTestContext, RulesTestEnvironment} from '@firebase/rules-unit-testing/dist/src/public_types';
import {SystemLogEntry, SystemLogsService} from './services/system-logs/system-logs.service';
import {servicesInitFirebase} from './services';
import {FirebaseFirestore} from '@firebase/firestore-types';
import {Bucket, Storage} from '@google-cloud/storage';
import {FirebaseAuth} from '@firebase/auth-types';
import {FirebaseDatabase} from '@firebase/database-types';
import path from 'node:path';
import * as admin from 'firebase-admin';

export const firestoreRules = `
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if true;
    }
  }
}`;

export const storageRules = `
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /{allPaths=**} {
      allow read, write: if true;
    }
  }
}`;

export interface TestEnvironmentContext {
  env: RulesTestEnvironment;
  context: RulesTestContext;
  auth: FirebaseAuth;
  database: FirebaseDatabase;
  firestore: FirebaseFirestore;
  storage: Storage;
  bucket: Bucket;
}

// Initialize admin SDK to interact with emulator
process.env['FIRESTORE_EMULATOR_HOST'] = '127.0.0.1:5010';
process.env['FIREBASE_STORAGE_EMULATOR_HOST'] = '127.0.0.1:5012';
admin.initializeApp();

export function setupFirebaseTestEnvironment() {
  const testEnvironmentContext: TestEnvironmentContext = {} as any;
  testEnvironmentContext.storage = {} as any as Storage;
  beforeAll(async () => {
    testEnvironmentContext.env = await initializeTestEnvironment({
      projectId: 'test',
      firestore: {host: '127.0.0.1', port: 5010, rules: firestoreRules},
      database: {host: '127.0.0.1', port: 5011},
      storage: {host: '127.0.0.1', port: 5012, rules: storageRules},
    });
    const context = testEnvironmentContext.env.unauthenticatedContext();
    testEnvironmentContext.auth = null as any;
    testEnvironmentContext.database = context.database() as FirebaseDatabase;
    testEnvironmentContext.firestore = context.firestore();

    const storage = admin.storage();
    testEnvironmentContext.storage = storage as any;
    testEnvironmentContext.bucket = storage.bucket('test-bucket') as any;

    servicesInitFirebase(testEnvironmentContext.firestore);

    // Disable logs during testing
    const logEntry = {insert: () => null, update: () => null} as unknown as SystemLogEntry;
    jest.spyOn(SystemLogsService, 'log').mockReturnValue(Promise.resolve(logEntry));
  });

  beforeEach(async () => {
    await testEnvironmentContext.env.clearDatabase();
    await testEnvironmentContext.env.clearFirestore();
    await testEnvironmentContext.env.clearStorage();
  });

  afterAll(async () => {
    await testEnvironmentContext.env.cleanup();
  });

  return testEnvironmentContext;
}

export async function setupLargeGZFile(bucket: Bucket) {
  const gzFile = 'tests-assets/large-amazon-report-example.gz';
  const localFilePath = path.join(__dirname, gzFile);
  const destination = 'report.gz';
  await bucket.upload(localFilePath, {destination});
  return bucket.file(destination).publicUrl();
}
