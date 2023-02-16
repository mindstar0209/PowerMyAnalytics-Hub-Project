import {CartStackConnector} from './cartstack.connector';
import {testConnectorOnline} from '@pma-functions/connectors-base/src/connector/connector.extend-online-spec';
import {auth, database, firestore} from '@pma-functions/core/src/firebase';

describe('CartStack Connector', () => {
  const context: any = {
    connector: new CartStackConnector(database(), firestore(), auth()),
    accountId: 'cartstack-k5JcXVtK',
    organizationId: 'LythOlpWZHzQFv6XPeRV',
  };

  testConnectorOnline(context);
});
