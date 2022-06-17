import {initializeTestEnvironment} from '@firebase/rules-unit-testing';
import {RulesTestContext, RulesTestEnvironment} from '@firebase/rules-unit-testing/dist/src/public_types';
import firebase from 'firebase/compat';
import {SystemLogEntry, SystemLogsService} from './services/system-logs/system-logs.service';
import {servicesInitFirebase} from './services';
import {FirebaseFirestore} from '@firebase/firestore-types';
import {FirebaseStorage} from '@firebase/storage-types';

const rules = `
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if true;
    }
  }
}`;

interface TestEnvironmentContext {
  env: RulesTestEnvironment;
  context: RulesTestContext;
  database: firebase.database.Database;
  firestore: FirebaseFirestore;
  storage: FirebaseStorage;
}

export function setupFirebaseTestEnvironment() {
  const testEnvironmentContext: TestEnvironmentContext = {} as any;

  beforeAll(async () => {
    testEnvironmentContext.env = await initializeTestEnvironment({
      projectId: 'test',
      firestore: {host: 'localhost', port: 8080, rules},
      database: {host: 'localhost', port: 9000},
      storage: {host: 'localhost', port: 9199},
    });
    const context = testEnvironmentContext.env.unauthenticatedContext();
    testEnvironmentContext.database = context.database();
    testEnvironmentContext.firestore = context.firestore();
    testEnvironmentContext.storage = context.storage();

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
