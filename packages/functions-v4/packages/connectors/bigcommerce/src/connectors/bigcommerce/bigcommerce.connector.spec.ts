import {BigCommerceConnector} from './bigcommerce.connector';
import {testConnector} from '@pma-functions/connectors-base/src/connector/connector.extend-spec';
import {setupFirebaseTestEnvironment, TestEnvironmentContext} from '@pma-functions/core/src/firebase.extend-spec';

type TestEnvironment = TestEnvironmentContext & {connector: BigCommerceConnector};

describe('BigCommerce Connector', () => {
  const testEnvironment = setupFirebaseTestEnvironment() as TestEnvironment;

  beforeEach(() => {
    testEnvironment.connector = new BigCommerceConnector(
      testEnvironment.database,
      testEnvironment.firestore,
      testEnvironment.auth,
      testEnvironment.storage
    );
  });

  testConnector(testEnvironment);
});
