import {WoocommerceConnector} from './woocommerce.connector';
import {testConnector} from '@pma-functions/connectors-base/src/connector/connector.extend-spec';
import {setupFirebaseTestEnvironment, TestEnvironmentContext} from '@pma-functions/core/src/firebase.extend-spec';

type TestEnvironment = TestEnvironmentContext & {connector: WoocommerceConnector};

describe('Woocommerce Connector', () => {
  const testEnvironment = setupFirebaseTestEnvironment() as TestEnvironment;

  beforeEach(() => {
    testEnvironment.connector = new WoocommerceConnector(
      testEnvironment.database,
      testEnvironment.firestore,
      testEnvironment.auth
    );
  });

  testConnector(testEnvironment);
});
