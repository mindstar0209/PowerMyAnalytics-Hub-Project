import {SnapchatConnector} from './snapchat.connector';
import {testConnector} from '@pma-functions/connectors-base/src/connector/connector.extend-spec';
import {setupFirebaseTestEnvironment, TestEnvironmentContext} from '@pma-functions/core/src/firebase.extend-spec';

type TestEnvironment = TestEnvironmentContext & {connector: SnapchatConnector};

describe('Snapchat Connector (offline)', () => {
  const testEnvironment = setupFirebaseTestEnvironment() as TestEnvironment;

  beforeEach(() => {
    testEnvironment.connector = new SnapchatConnector(
      testEnvironment.database,
      testEnvironment.firestore,
      testEnvironment.auth,
      testEnvironment.storage
    );
  });

  testConnector(testEnvironment);
});
