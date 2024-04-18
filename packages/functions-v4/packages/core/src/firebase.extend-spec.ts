import {initializeTestEnvironment} from '@firebase/rules-unit-testing';
import {RulesTestContext, RulesTestEnvironment} from '@firebase/rules-unit-testing/dist/src/public_types';
import {SystemLogEntry, SystemLogsService} from './services/system-logs/system-logs.service';
import {servicesInitFirebase} from './services';
import {FirebaseFirestore} from '@firebase/firestore-types';
import {Bucket, Storage} from '@google-cloud/storage';
import fetch from 'node-fetch';
import {FirebaseAuth} from '@firebase/auth-types';
import {FirebaseDatabase} from '@firebase/database-types';
import * as fs from 'node:fs';
import path from 'node:path';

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
    const storage = context.storage(); // Need to mock firebase storage object
    testEnvironmentContext.bucket = {
      upload: (p: string, options: any) => {
        const fileData = fs.readFileSync(p);
        return storage.ref(options.destination).put(fileData);
      },
      file: (p: string) => {
        const ref = storage.ref(p);
        let isExists = false;
        return {
          exists: () => {
            return [isExists];
          },
          save: (data: any) => {
            isExists = true;
            if (typeof data === 'string') {
              return ref.putString(data);
            }
            return ref.put(data);
          },
          publicUrl: () => ref.getDownloadURL(),
          download: async () => {
            const url = await ref.getDownloadURL();
            const req = await fetch(url);
            const buffer = await req.buffer();
            return [buffer];
          },
          delete: () => ref.delete(),
        };
      },
    } as any as Bucket;

    testEnvironmentContext.storage = {
      bucket: () => testEnvironmentContext.bucket,
    } as any as Storage;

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
