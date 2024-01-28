import {GoogleSearchConsoleConnector} from './google_searchconsole.connector';
import {testConnector} from '@pma-functions/connectors-base/src/connector/connector.extend-spec';
import {setupFirebaseTestEnvironment, TestEnvironmentContext} from '@pma-functions/core/src/firebase.extend-spec';

type TestEnvironment = TestEnvironmentContext & {connector: GoogleSearchConsoleConnector};

describe('GoogleSearchConsole Connector', () => {
  const testEnvironment = setupFirebaseTestEnvironment() as TestEnvironment;

  beforeEach(() => {
    testEnvironment.connector = new GoogleSearchConsoleConnector(
      testEnvironment.database,
      testEnvironment.firestore,
      testEnvironment.auth,
      testEnvironment.storage
    );
  });

  testConnector(testEnvironment);
});
