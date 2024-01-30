import {AppleSearchAdsConnector} from './applesearchads.connector';
import {testConnector} from '@pma-functions/connectors-base/src/connector/connector.extend-spec';
import {setupFirebaseTestEnvironment, TestEnvironmentContext} from '@pma-functions/core/src/firebase.extend-spec';

type TestEnvironment = TestEnvironmentContext & {connector: AppleSearchAdsConnector};

describe('AppleSearchAds Connector', () => {
  const testEnvironment = setupFirebaseTestEnvironment() as TestEnvironment;

  beforeEach(() => {
    testEnvironment.connector = new AppleSearchAdsConnector(
      testEnvironment.database,
      testEnvironment.firestore,
      testEnvironment.auth,
      testEnvironment.storage
    );
  });

  testConnector(testEnvironment);
});
