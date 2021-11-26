import {initializeTestEnvironment} from '@firebase/rules-unit-testing';
import {RulesTestContext, RulesTestEnvironment} from '@firebase/rules-unit-testing/dist/src/public_types';
import firebase from 'firebase/compat';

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
  firestore: firebase.firestore.Firestore;

}

export function setupFirebaseTestEnvironment() {
  const testEnvironmentContext: TestEnvironmentContext = {} as any;

  beforeAll(async () => {
    testEnvironmentContext.env = await initializeTestEnvironment({
      projectId: 'test',
      firestore: {host: 'localhost', port: 8080, rules},
      database: {host: 'localhost', port: 9000},
    });
    const context = testEnvironmentContext.env.unauthenticatedContext();
    testEnvironmentContext.database = context.database();
    testEnvironmentContext.firestore = context.firestore();
  });

  beforeEach(async () => {
    await testEnvironmentContext.env.clearDatabase();
    await testEnvironmentContext.env.clearFirestore();
  });

  afterAll(async () => {
    await testEnvironmentContext.env.cleanup();
  });

  return testEnvironmentContext;
}
